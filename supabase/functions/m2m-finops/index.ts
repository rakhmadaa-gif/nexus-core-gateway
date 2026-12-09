import { evaluateMargin } from "./validator.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

function getSupabase() {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );
}

async function verifyPayment(paymentTxHash: string, amount: number) {
  // Panggil facilitator x402 untuk validasi Tx
  const response = await fetch(`${Deno.env.get("X402_FACILITATOR_URL")}/verify/${paymentTxHash}`, {
    headers: { "Authorization": `Bearer ${Deno.env.get("X402_API_KEY")}` }
  });
  const data = await response.json();
  return data.valid && data.amount >= amount;
}

async function getRuleConfig(supabase: any, tier: string) {
  const { data } = await supabase
    .from("cookie_jar_rules")
    .select("rule_config")
    .eq("tier_name", tier)
    .maybeSingle();
  return data?.rule_config;
}

export async function handleFinOpsCheck(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const { tier, payloadSize, paymentTxHash, idempotencyKey, client_wallet, clientWallet } = body;
    const resolvedClientWallet = client_wallet || clientWallet || null;

    if (!tier || typeof payloadSize !== "number" || !paymentTxHash || !idempotencyKey) {
      return new Response(JSON.stringify({ allowed: false, error: "Missing required fields" }), { status: 400 });
    }

    const supabase = getSupabase();
    
    // Verifikasi x402 payment
    const isPaid = await verifyPayment(paymentTxHash, payloadSize * 0.01); // 1 unit = 0.01 USD
    if (!isPaid) return new Response(JSON.stringify({ allowed: false, error: "Payment verification failed" }), { status: 402 });

    // Idempotency check
    const { data: existing } = await supabase.from("cookie_jar_incidents").select("id").eq("idempotency_key", idempotencyKey).maybeSingle();
    if (existing) return new Response(JSON.stringify({ allowed: false, error: "Duplicate idempotency key" }), { status: 409 });

    const rule = await getRuleConfig(supabase, tier);
    const evaluation = evaluateMargin(payloadSize, rule);
    
    if (!evaluation.allowed) {
      await supabase.from("cookie_jar_incidents").insert({
        tier,
        payload_size: payloadSize,
        client_wallet: resolvedClientWallet,
        idempotency_key: idempotencyKey,
        payment_tx_hash: paymentTxHash,
        payment_status: 'SETTLED',
        settled_amount_usd: payloadSize * 0.01,
        created_at: new Date().toISOString()
      });
      return new Response(JSON.stringify({ allowed: false, error: evaluation.reason }), { status: 403 });
    }

    // Catat rekam jejak pada jalur sukses (200) secara aman
    const { data: record } = await supabase.from("cookie_jar_incidents").insert({
      tier,
      payload_size: payloadSize,
      client_wallet: resolvedClientWallet,
      idempotency_key: idempotencyKey,
      payment_tx_hash: paymentTxHash,
      payment_status: 'PENDING',
      settled_amount_usd: 0,
      created_at: new Date().toISOString()
    }).select('incident_id').maybeSingle();

    return new Response(JSON.stringify({ allowed: true, incident_id: record?.incident_id ?? record?.id }), { status: 200 });
  } catch (e) {
    return new Response(JSON.stringify({ allowed: false, error: "Internal processing error" }), { status: 500 });
  }
}

Deno.serve(handleFinOpsCheck);
