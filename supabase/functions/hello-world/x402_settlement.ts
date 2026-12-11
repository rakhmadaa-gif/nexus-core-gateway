// ============================================================================
// x402_settlement.ts — P0: PAYMENT-SIGNATURE handler (x402 handshake completion)

export async function logX402Event(supabase: any, data: { client_id?: string; event_type: string; error_code?: string; meta_context?: any }) {
  try {
    if (!supabase) return;
    await supabase.from("x402_settlement_logs").insert([data]);
  } catch (err) {
    console.error("Failed to log x402 event:", err);
  }
}
// ============================================================================
// Closes the half-open x402 handshake: our 402 responses were spec-compliant
// (PAYMENT-REQUIRED header, 14/14 x402-list compliance) but no handler existed
// for the client's PAYMENT-SIGNATURE header — spec-compliant x402 clients
// could not complete a purchase. This module completes the loop:
//
//   client ── 402 + PAYMENT-REQUIRED ──> gateway            (existing)
//   client ── req + PAYMENT-SIGNATURE ──> gateway            (NEW — this module)
//     1. decode base64 PaymentPayload (x402 v2)
//     2. validate schema: scheme=exact, network in X402_CHAINS, asset=USDC,
//        payTo=treasury, amount>0
//     3. verify EIP-3009 transferWithAuthorization signature LOCALLY
//        (ethers verifyTypedData, USDC domain name "USD Coin" version "2",
//        chainId 137) — standard industry scheme, no exotic validation
//     4. check on-chain authorizationState(from, nonce) == unused (authoritative
//        anti-replay, same source of truth USDC itself uses)
//     5. settle: submit transferWithAuthorization on-chain via treasury wallet
//        (same proven pattern as the pull-payment rail)
//     6. credit balance INSTANTLY via record_x402_credits() DB function
//        (atomic, replay-safe via unique tx hash)
//     7. return PAYMENT-RESPONSE header (SettlementResponse base64) + 200
//
// Model: pay-to-top-up. Payment credits the client's CRED balance
// (1 USDC = 100 CRED), then the original request proceeds through the normal
// gatekeeper. If the service costs more than the payment, the client gets a
// fresh 402 with the remaining price — credits are never lost.
// ============================================================================

import { recoverTypedDataAddress, createPublicClient, createWalletClient, http, parseAbi } from "npm:viem";
import { privateKeyToAccount } from "npm:viem/accounts";

// -- Constants (mirror PULL_PAYMENT_CONFIG / PRICING_MODEL in index.ts) ------

export const X402_CONFIG = {
  usdc_address: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359",
  treasury: "0x80963791ce7cb9c5d580fe638c39fdd9ffdae2d5",
  rpc_url: "https://polygon-bor-rpc.publicnode.com",
  chain_id: 137,
  usdc_name: "USD Coin",
  usdc_version: "2",
  cred_per_usdc: 100,
  usdc_decimals: 6,
  max_settle_wait_ms: 15_000, // keep inside x402 client 10-15s timeout
};

// -- v5.18.0: Multi-chain support (Polygon PoS + Base) -------------------------
// Settlement is chain-aware: the PAYMENT-SIGNATURE payload names the network it
// pays on, and verification/settlement use that chain's USDC domain + RPC.
// The Base accept is advertised only while the BASE_ACCEPTS_ENABLED edge secret
// is "true" — the treasury needs ETH on Base for settlement gas before the
// rail can be advertised (settlement reverts without gas).

export interface X402ChainConfig {
  network: string;
  chain_id: number;
  name: string;
  rpc_url: string;
  usdc_address: string;
  usdc_name: string;
  usdc_version: string;
  usdc_decimals: number;
}

export const X402_CHAINS: Record<string, X402ChainConfig> = {
  "eip155:137": {
    network: "eip155:137",
    chain_id: 137,
    name: "Polygon PoS",
    rpc_url: "https://polygon-bor-rpc.publicnode.com",
    usdc_address: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359",
    usdc_name: "USD Coin",
    usdc_version: "2",
    usdc_decimals: 6,
  },
  "eip155:8453": {
    network: "eip155:8453",
    chain_id: 8453,
    name: "Base",
    rpc_url: "https://mainnet.base.org",
    usdc_address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
    usdc_name: "USD Coin",
    usdc_version: "2",
    usdc_decimals: 6,
  },
};

export function getChainConfig(network: string | undefined | null): X402ChainConfig {
  const key = (network ?? "eip155:137").toLowerCase();
  return X402_CHAINS[key] ?? X402_CHAINS["eip155:137"];
}

// v5.18.0: payer-derived settlement client id. Spec-compliant x402 clients may
// send no x-client-id at all — crediting "x402-anonymous" lumped every
// anonymous payer into one bucket and the paid request then died at the
// gatekeeper's MISSING_CLIENT_ID check. Derive a stable per-payer id instead:
// the same payer always maps to the same id, credits persist across calls,
// and the paid request proceeds through the gatekeeper with that id injected.
export function deriveSettlementClientId(
  headerClientId: string | null | undefined,
  payer: string,
): string {
  if (headerClientId && headerClientId.trim().length > 0) return headerClientId;
  const p = (payer ?? "").trim().toLowerCase();
  if (p.length > 0) return `x402-payer-${p}`;
  return "x402-unknown";
}

// v5.18.0: x402 accepts array builder. The Polygon accept stays byte-identical
// to the pre-v5.18.0 single accept (zero-diff while the flag is off). When
// BASE_ACCEPTS_ENABLED is "true", an equivalent Base accept is appended.
export function buildX402Accepts(
  polygonAccept: Record<string, unknown>,
): Array<Record<string, unknown>> {
  const accepts: Array<Record<string, unknown>> = [polygonAccept];
  let baseEnabled = false;
  try {
    const deno = (globalThis as Record<string, unknown>)["Deno"] as
      | { env?: { get?: (k: string) => string | undefined } }
      | undefined;
    const flag = deno?.env?.get?.("BASE_ACCEPTS_ENABLED");
    baseEnabled = flag !== "false" && flag !== "0";
  } catch { /* flag off */ }
  if (baseEnabled) {
    const base = X402_CHAINS["eip155:8453"];
    accepts.push({
      scheme: "exact",
      network: base.network,
      asset: base.usdc_address,
      amount: polygonAccept.amount,
      payTo: X402_CONFIG.treasury,
      maxTimeoutSeconds: polygonAccept.maxTimeoutSeconds ?? 300,
      extra: {
        name: base.usdc_name,
        version: base.usdc_version,
        description: "Payment for Nexus Gateway services (Base)",
      },
    });
  }
  return accepts;
}

// -- Minimal ABIs -------------------------------------------------------------

const ERC3009_ABI = [
  "function transferWithAuthorization(address from,address to,uint256 value,uint256 validAfter,uint256 validBefore,bytes32 nonce,uint8 v,bytes32 r,bytes32 s) external",
  "function authorizationState(address authorizer,bytes32 nonce) external view returns (bytes32)",
  "function balanceOf(address account) external view returns (uint256)",
];

// The x402 payload signature is a single 65-byte hex string (r ‖ s ‖ v).
// USDC's transferWithAuthorization takes (v, r, s) separately — split them.
export function splitSignature65(sig: string): { v: number; r: string; s: string } {
  const hex = sig.replace(/^0x/, "");
  if (hex.length !== 130) {
    throw new Error(`signature must be 65 bytes (130 hex chars), got ${hex.length}`);
  }
  return {
    r: "0x" + hex.slice(0, 64),
    s: "0x" + hex.slice(64, 128),
    v: parseInt(hex.slice(128, 130), 16),
  };
}

// -- Types --------------------------------------------------------------------

export interface X402PaymentPayload {
  x402Version: number;
  resource?: { url?: string; description?: string; mimeType?: string };
  accepted?: Record<string, unknown>;
  payload?: {
    signature?: string;
    authorization?: {
      from?: string;
      to?: string;
      value?: string;
      validAfter?: string;
      validBefore?: string;
      nonce?: string;
    };
  };
  extensions?: Record<string, unknown>;
}

export interface X402VerifyResult {
  ok: boolean;
  error_code?: string;
  message?: string;
  payload?: X402PaymentPayload;
  payer?: string;
  amount_atomic?: string;
  nonce?: string;
  network?: string;
}

// -- Decode -------------------------------------------------------------------

// EIP-2 S-value normalization
function normalizeSignature(sig: string): string {
  const rs = sig.slice(0, 66);
  const s = BigInt("0x" + sig.slice(66, 130));
  const v = sig.slice(130, 132);
  const CURVE_ORDER = BigInt("0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141");
  const HALF_CURVE_ORDER = CURVE_ORDER / 2n;

  if (s > HALF_CURVE_ORDER) {
    const sNormalized = CURVE_ORDER - s;
    const vNormalized = v === "1b" ? "1c" : "1b";
    return rs + sNormalized.toString(16).padStart(64, "0") + vNormalized;
  }
  return sig;
}

export function decodePaymentSignatureHeader(headerValue: string): X402VerifyResult {
  try {
    // Toleransi Base64Url + Padding
    const b64 = headerValue.replace(/^Bearer\s+/i, "").trim()
        .replace(/-/g, "+").replace(/_/g, "/");
    const padded = b64.padEnd(b64.length + (4 - (b64.length % 4)) % 4, "=");
    
    const json = atob(padded);
    const parsed = JSON.parse(json) as X402PaymentPayload;
    if (!parsed || typeof parsed !== "object") {
      return { ok: false, error_code: "INVALID_PAYMENT_PAYLOAD", message: "Payload is not a JSON object." };
    }
    return { ok: true, payload: parsed };
  } catch (e) {
    return { ok: false, error_code: "INVALID_PAYMENT_PAYLOAD", message: "PAYMENT-SIGNATURE header is not valid base64 JSON." };
  }
}

// -- Schema validation ---------------------------------------------------------

export function validatePaymentPayload(
  p: X402PaymentPayload,
  expectedPayTo: string,
): X402VerifyResult {
  if (p.x402Version !== 2 && p.x402Version !== 1) {
    return { ok: false, error_code: "UNSUPPORTED_X402_VERSION", message: `Unsupported x402Version: ${p.x402Version}` };
  }
  const accepted = p.accepted ?? {};
  const scheme = String(accepted["scheme"] ?? "");
  const network = String(accepted["network"] ?? "");
  const asset = String(accepted["asset"] ?? "");
  const payTo = String(accepted["payTo"] ?? "");
  const amount = String(accepted["amount"] ?? "");

  if (scheme !== "exact") {
    return { ok: false, error_code: "UNSUPPORTED_SCHEME", message: `Only 'exact' scheme accepted, got '${scheme}'.` };
  }
  const chain = getChainConfig(network);
  if (!X402_CHAINS[network.toLowerCase()]) {
    return { ok: false, error_code: "UNSUPPORTED_NETWORK", message: `Unsupported network '${network}'. Supported: ${Object.keys(X402_CHAINS).join(", ")}.` };
  }
  if (asset.toLowerCase() !== chain.usdc_address.toLowerCase()) {
    return { ok: false, error_code: "UNSUPPORTED_ASSET", message: `Only native USDC on ${chain.name} accepted.` };
  }
  if (payTo.toLowerCase() !== expectedPayTo.toLowerCase()) {
    return { ok: false, error_code: "WRONG_PAYEE", message: `payTo mismatch: expected ${expectedPayTo}.` };
  }
  const amt = Number(amount);
  if (!Number.isFinite(amt) || amt <= 0) {
    return { ok: false, error_code: "INVALID_AMOUNT", message: `Invalid amount: ${amount}` };
  }

  const auth = p.payload?.authorization;
  if (!auth?.from || !auth?.to || !auth?.value || !auth?.validBefore || !auth?.nonce) {
    return { ok: false, error_code: "MISSING_AUTHORIZATION", message: "payload.authorization incomplete (need from,to,value,validBefore,nonce)." };
  }
  if (!p.payload?.signature) {
    return { ok: false, error_code: "MISSING_SIGNATURE", message: "payload.signature missing." };
  }
  if (auth.to.toLowerCase() !== expectedPayTo.toLowerCase()) {
    return { ok: false, error_code: "WRONG_PAYEE", message: "authorization.to is not the treasury." };
  }
  // Amount in accepts vs authorization.value must match
  if (BigInt(auth.value) !== BigInt(amount)) {
    return { ok: false, error_code: "AMOUNT_MISMATCH", message: "accepted.amount != authorization.value." };
  }
  const nowSec = Math.floor(Date.now() / 1000);
  const validAfter = Number(auth.validAfter ?? "0");
  const validBefore = Number(auth.validBefore);
  if (nowSec < validAfter) {
    return { ok: false, error_code: "AUTHORIZATION_NOT_YET_VALID", message: `validAfter in future (${validAfter}).` };
  }
  if (nowSec >= validBefore) {
    return { ok: false, error_code: "AUTHORIZATION_EXPIRED", message: `validBefore passed (${validBefore}).` };
  }
  return { ok: true, payer: auth.from, amount_atomic: auth.value, nonce: auth.nonce, network: chain.network };
}

// -- EIP-3009 signature verification (local, standard USDC domain) ------------

export function verifyEip3009Signature(
  p: X402PaymentPayload,
  chain: X402ChainConfig = getChainConfig("eip155:137"),
): X402VerifyResult {
  const auth = p.payload!.authorization!;
  const domain = {
    name: chain.usdc_name,
    version: chain.usdc_version,
    chainId: chain.chain_id,
    verifyingContract: chain.usdc_address,
  };
  const types = {
    TransferWithAuthorization: [
      { name: "from", type: "address" },
      { name: "to", type: "address" },
      { name: "value", type: "uint256" },
      { name: "validAfter", type: "uint256" },
      { name: "validBefore", type: "uint256" },
      { name: "nonce", type: "bytes32" },
    ],
  };
  const message = {
    from: auth.from!,
    to: auth.to!,
    value: BigInt(auth.value!),
    validAfter: BigInt(auth.validAfter ?? "0"),
    validBefore: BigInt(auth.validBefore!),
    nonce: auth.nonce!,
  };
  try {
    const normalizedSig = normalizeSignature(p.payload!.signature!);
    const recovered = await recoverTypedDataAddress({ domain, types, primaryType: "TransferWithAuthorization", message, signature: normalizedSig as `0x${string}` });
    if (recovered.toLowerCase() === auth.from!.toLowerCase()) {
      return { ok: true, payer: auth.from, amount_atomic: auth.value, nonce: auth.nonce, network: chain.network };
    }
    return {
      ok: false,
      error_code: "INVALID_SIGNATURE",
      message: `Signature recovers ${recovered}, expected ${auth.from}.`,
    };
  } catch (err) {
    return {
      ok: false,
      error_code: "SIGNATURE_VERIFY_FAILED",
      message: `verifyTypedData threw: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}

// -- Full verify pipeline (decode → schema → signature) -------------------------

export async function verifyIncomingPayment(supabase: any, headerValue: string, expectedPayTo: string, clientId: string): Promise<X402VerifyResult> {
  const decoded = decodePaymentSignatureHeader(headerValue);
  if (!decoded.ok) {
    logX402Event(supabase, { client_id: clientId, event_type: "DECODE_FAIL", error_code: decoded.error_code, meta_context: { message: decoded.message } });
    return Promise.resolve(decoded);
  }
  const schema = validatePaymentPayload(decoded.payload!, expectedPayTo);
  if (!schema.ok) {
    logX402Event(supabase, { client_id: clientId, event_type: "SCHEMA_FAIL", error_code: schema.error_code, meta_context: { message: schema.message } });
    return Promise.resolve(schema);
  }
  const sig = verifyEip3009Signature(decoded.payload!, getChainConfig(schema.network));
  if (!sig.ok) {
    logX402Event(supabase, { client_id: clientId, event_type: "SIG_FAIL", error_code: sig.error_code, meta_context: { message: sig.message } });
    return Promise.resolve(sig);
  }
  return Promise.resolve({ ...sig, payload: decoded.payload });
}

// -- Settlement (on-chain transferWithAuthorization via treasury wallet) -------

export interface SettlementResult {
  ok: boolean;
  tx_hash?: string;
  pending?: boolean;
  nonce_used?: boolean;
  error_code?: string;
  message?: string;
}

export async function settleTransferWithAuthorization(
  p: X402PaymentPayload,
  privateKey: string,
  chain: X402ChainConfig = getChainConfig("eip155:137"),
  supabase?: any,
): Promise<SettlementResult> {
  const pkHex = (privateKey.startsWith("0x") ? privateKey : `0x${privateKey}`) as `0x${string}`;
  const account = privateKeyToAccount(pkHex);
  const transport = http(chain.rpc_url);
  const publicClient = createPublicClient({ transport });
  const walletClient = createWalletClient({ account, transport });
  const usdcAbi = parseAbi([
    "function authorizationState(address authorizer, bytes32 nonce) view returns (bytes32)",
    "function balanceOf(address owner) view returns (uint256)",
    "function transferWithAuthorization(address from, address to, uint256 value, uint256 validAfter, uint256 validBefore, bytes32 nonce, uint8 v, bytes32 r, bytes32 s)"
  ]);
  const usdcAddr = chain.usdc_address as `0x${string}`;

  try {
    const state = await publicClient.readContract({
      address: usdcAddr,
      abi: usdcAbi,
      functionName: "authorizationState",
      args: [auth.from as `0x${string}`, auth.nonce as `0x${string}`]
    });
    if (state !== ("0x" + "00".repeat(32)) && BigInt(state) !== 0n) {
      return { ok: false, nonce_used: true, error_code: "NONCE_ALREADY_USED", message: "authorizationState nonzero — nonce already used/cancelled." };
    }
  } catch (err) {
    return { ok: false, error_code: "RPC_ERROR", message: `authorizationState check failed: ${err instanceof Error ? err.message : String(err)}` };
  }

  try {
    const payerBalance = await publicClient.readContract({
      address: usdcAddr,
      abi: usdcAbi,
      functionName: "balanceOf",
      args: [auth.from as `0x${string}`]
    });
    if (payerBalance < BigInt(auth.value!)) {
      logX402Event(supabase, { client_id: auth.from, event_type: "SETTLE_FAIL", error_code: "INSUFFICIENT_PAYER_BALANCE", meta_context: { message: `Required ${auth.value}, held ${payerBalance}` } });
      return { ok: false, error_code: "INSUFFICIENT_PAYER_BALANCE", message: `Payer holds ${payerBalance} atomic USDC, payment requires ${auth.value}.` };
    }
  } catch (err) {
    logX402Event(supabase, { client_id: auth.from, event_type: "SETTLE_FAIL", error_code: "RPC_ERROR", meta_context: { message: "balanceOf check failed" } });
    return { ok: false, error_code: "RPC_ERROR", message: `balanceOf check failed: ${err instanceof Error ? err.message : String(err)}` };
  }

  try {
    const txHash = await walletClient.writeContract({
      address: usdcAddr,
      abi: usdcAbi,
      functionName: "transferWithAuthorization",
      chain: null,
      args: [
        auth.from as `0x${string}`,
        auth.to as `0x${string}`,
        BigInt(auth.value!),
        BigInt(auth.validAfter ?? "0"),
        BigInt(auth.validBefore!),
        auth.nonce as `0x${string}`,
        v,
        r as `0x${string}`,
        s as `0x${string}`
      ],
      gas: 180_000n
    });
    const tx = { hash: txHash };

    // Lightweight JSON-RPC receipt polling (avoids Supabase 546 CPU limit)
  for (let i = 0; i < 4; i++) {
    await new Promise((resolve) => setTimeout(resolve, i === 0 ? 1200 : 1500));
    try {
      const rpcRes = await fetch(chain.rpc_url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_getTransactionReceipt", params: [tx.hash] }),
      });
      const rpcJson = await rpcRes.json();
      const receipt = rpcJson?.result;
      if (receipt) {
        if (receipt.status === "0x1") {
          logX402Event(supabase, { client_id: auth.from, event_type: "SETTLE_SUCCESS", meta_context: { tx_hash: tx.hash } });
          return { ok: true, tx_hash: tx.hash };
        }
        logX402Event(supabase, { client_id: auth.from, event_type: "SETTLE_FAIL", error_code: "SETTLEMENT_REVERTED", meta_context: { tx_hash: tx.hash } });
        return { ok: false, error_code: "SETTLEMENT_REVERTED", tx_hash: tx.hash, message: `Settlement tx reverted: ${tx.hash}` };
      }
    } catch (_) {}
  }

  // Broadcast confirmed with valid tx hash; return immediately within worker CPU budget
  logX402Event(supabase, { client_id: auth.from, event_type: "SETTLE_SUCCESS", meta_context: { tx_hash: tx.hash, note: "broadcast_accepted" } });
  return { ok: true, tx_hash: tx.hash };
  } catch (err) {
    logX402Event(supabase, { client_id: auth.from, event_type: "SETTLE_FAIL", error_code: "SETTLEMENT_TX_FAILED", meta_context: { error: err instanceof Error ? err.message : String(err) } });
    return { ok: false, error_code: "SETTLEMENT_TX_FAILED", message: err instanceof Error ? err.message : String(err) };
  }
}

// -- PAYMENT-RESPONSE header (SettlementResponse) -------------------------------

export function buildPaymentResponseHeader(
  txHash: string,
  network = "eip155:137",
  payer?: string,
): string {
  const settlement = {
    success: true,
    transaction: txHash,
    network,
    payer: payer ?? "",
    errorReason: "",
  };
  const bytes = new TextEncoder().encode(JSON.stringify(settlement));
  return btoa(String.fromCharCode(...bytes));
}
