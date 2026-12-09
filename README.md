# Nexus Gateway — M2M Legal-Code Services for Web3

> **Autonomous legal-code engine** that generates verified structured data, audited Solidity smart contracts, and bilingual (English-Indonesian) legal contracts — mapped directly to code functions via Digital Twin v3.1 technology.

[![Deployed](https://img.shields.io/badge/status-DEPLOYED-brightgreen)](https://supabase.com/dashboard/project/xibzsthfrbomefnvbicb/functions)
[![Version](https://img.shields.io/badge/version-v4.0.0--frontier-blue)](#)
[![Network](https://img.shields.io/badge/network-Polygon%20PoS-8247E5)](https://polygonscan.com/address/0xDEEc5BE05F0911b4aCD7FB6C8a4aa603C13F60e4)
[![Latency](https://img.shields.io/badge/latency-~3ms-orange)](#)
[![Python](https://img.shields.io/badge/Python-3.8+-blue)](./sdk/python/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0+-blue)](./sdk/typescript/)
[![CrewAI](https://img.shields.io/badge/CrewAI-compatible-orange)](./sdk/python/)
[![LangChain](https://img.shields.io/badge/LangChain-compatible-green)](./sdk/python/)
[![License](https://img.shields.io/badge/license-MIT-green)](#)
[![ERC-8004](https://img.shields.io/badge/ERC--8004-Agent%20%23636-8247E5)](https://polygonscan.com/tx/0x0b78a5f710069917f93d8c9bf130a3b65f06547742099f4e89914ada40bba4d8)
[![x402-list](https://x402-list.com/badge/nexus-gateway.svg?data=uptime)](https://x402-list.com/services/nexus-gateway)
[![x402-list Fitness](https://x402-list.com/badge/nexus-fitness-attestation.svg?data=uptime)](https://x402-list.com/services/nexus-fitness-attestation)

## M2M Autonomous Payment Quickstart (x402)

```typescript
import { x402Fetch } from "@x402/fetch";

const response = await x402Fetch("https://xibzsthfrbomefnvbicb.supabase.co/functions/v1/hello-world", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    service_type: "structured_data",
    params: { schema_type: "erc20_metadata", name: "BaseToken", symbol: "BTK", decimals: 18 }
  }),
  // Supports Polygon (eip155:137) or Base (eip155:8453) USDC settlement automatically
});
const data = await response.json();
```
---

## ⚡ Proof It Works: The Engine Caught History's Most Expensive Bugs

We ran six infamous smart contract disasters through the **production engine, live**
(2026-10-05, v5.7.2-frontier) — all breach scenarios fired correctly, median latency
**12.5 ms**:

| Historic Contract | Loss | Verdict | Latency |
|---|---|---|---|
| The DAO (2016 — forked Ethereum) | $60M | 🔴 CRITICAL (BS-006 + BS-013) | 44 ms |
| Unprotected (Parity-class) | $280M class | 🔴 CRITICAL (BS-013) | 8 ms |
| The Run (bad randomness) | ~$800K | 🔴 CRITICAL (BS-012) | 13 ms |
| SpankChain (2018 reentrancy) | $40K | 🟠 HIGH (BS-006) | 43 ms |
| King of the Ether Throne | ~$150K | 🟠 HIGH (BS-006) | 12 ms |
| Rubixi (pyramid scheme) | ~$13K | 🟡 MEDIUM (BS-009) | 12 ms |

**Read the full writeup → [audits/HISTORIC_BUGS_TEASER.md](./audits/HISTORIC_BUGS_TEASER.md)**

### 🔄 Closed Loop: Our Own Finding Became a Permanent Rule

The strongest proof is not catching other people's history — it is codifying our own:

| Finding | Class | Outcome | Today |
|---|---|---|---|
| [GHSA-3g9w-x8qp-2qpq](https://github.com/jk-labs-inc/confetti/security/advisories/GHSA-3g9w-x8qp-2qpq) — Confetti phantom vote (CWE-284, **High**) | Vote without existence check | Maintainer fix in **5 hours** (v6.22), reporter credit | **BS-014** permanent detection rule since `v5.14.0-frontier`; the original vulnerable `Governor.sol` is frozen in our regression corpus as negative control NC16 — re-verified on every engine upgrade |

Manual audit → responsible disclosure → permanent machine-checkable rule. Every breach
scenario (BS-001…BS-014) follows this loop. [Verification trace →](https://rakhmadaa-gif.github.io/nexus-core-gateway/r/GHSA-3g9w-x8qp-2qpq.md)

**Try the free 13 ms dry-run now:**

```bash
curl -X POST https://xibzsthfrbomefnvbicb.supabase.co/functions/v1/hello-world/gateway/dry-run \
  -H "Content-Type: application/json" \
  -d '{"source_code": "contract T { function transfer(address t, uint256 a) public { } }"}'
```

Full fitness attestation (gas rank + CVSS-parsed advisories + exploitability + source
match): **`POST /x402/fitness/full` — $2.25 USDC via x402**, no signup, no account.

---

## ERC-8004 On-Chain Identity

Nexus Gateway is registered as **Agent ID 636** on the ERC-8004 IdentityRegistry (Polygon Mainnet).

| Field | Value |
|---|---|
| Agent ID | 636 |
| Registry | `0x8004A169FB4a3325136EB29fA0ceB6D2e539a432` |
| Transaction | [`0x0b78a5f7...`](https://polygonscan.com/tx/0x0b78a5f710069917f93d8c9bf130a3b65f06547742099f4e89914ada40bba4d8) |
| Block | 9,331,172 |
| Owner | `0x80963791cE7cB9c5d580Fe638C39FDd9ffdaE2d5` |
| Agent URI | [agent.json](./.well-known/agent.json) |

**On-Chain Metadata:**
- `category` = `legal-code`
- `version` = `4.0.0-frontier`
- `gateway` = `0xDEEc5BE05F0911b4aCD7FB6C8a4aa603C13F60e4`
- `sla` = `99.9`

---

## What is Nexus Gateway?

Nexus Gateway is a **Machine-to-Machine (M2M) API** that serves other AI agents, smart contracts, and automated systems. It combines three disciplines into one endpoint:

1. **Legal Contract Generation** — Bilingual (EN/ID) legal contracts with clause-by-clause structure
2. **Smart Contract Auditing** — Solidity code generation with deep parsing and breach simulation
3. **Digital Twin Mapping** — Every legal clause is mapped to specific code functions with breach conditions

### Why use Nexus?

| Problem | Nexus Solution |
|---|---|
| Legal contracts and smart contracts are created separately, often misaligned | Digital Twin v3.1 maps every legal clause to exact code lines (bipolar mapping) |
| Smart contract security audits are expensive and slow | Free instant dry-run with 13 breach scenarios (incl. unbounded iteration DoS, revert-blocking payout, signature binding) + nonce/replay defense |
| Cross-border (ID/EN) legal agreements are hard to standardize | Built-in bilingual EN/ID legal contract generation |
| Payment rails for API services are complex | USDC pull-payment on Polygon (EIP-712 Permit → auto-credit) |

---

### Architecture — from request to verifiable proof

One edge function. Every paid response is **signed, anchored on-chain daily, and verifiable by anyone — for free**.

```
┌──────────────────────┐
│      M2M CLIENT       │   x402 agent · CI job · GitHub Action · bot
└──────────┬───────────┘
           │  POST {repo | files | source_code}
           │  + PAYMENT-SIGNATURE (x402 → EIP-3009 USDC)
           ▼
┌─────────────────────────────────────────────────────────────┐
│           NEXUS GATEWAY — single edge function              │
│                                                             │
│  ① paywallPrecheck → 402 x402 envelope (price up front)    │
│  ② EVM SENTINEL ENGINE                                      │
│     • Solidity deep parse → 15 breach scenarios BS-001…015  │
│     • MODEXP gas regimes — probe-verified per chain         │
│     • dependency fitness — GHSA/CVE (OSV) · SPDX · SBOM      │
│     • reachability verdicts · gas rank · forensic tier      │
│  ③ billing — EIP-3009 settle · EIP-712 pull (Gateway.sol)   │
│  ④ SIGNED ATTESTATION — EIP-712 · ERC-8004 Agent #636       │
└──────┬────────────────┬───────────────────┬─────────────────┘
       ▼                ▼                   ▼
┌─────────────┐  ┌───────────────┐  ┌────────────────────┐
│ SUPABASE DB │  │  POLYGON L1   │  │  IPFS dual-pin     │
│ audit trail │  │ Merkle anchor │  │  Pinata + Filebase │
│ (append-only│  │ daily root ·  │  │  forensic bundle   │
│  poa_ledger)│  │ USDC treasury │  │  (CID)             │
└─────────────┘  └───────────────┘  └────────────────────┘
       ▲                ▲                   ▲
       └────────────────┴───────────────────┘
   GET /attestations + /attestations/proof — free, no auth:
   EIP-712 recover → ownerOf(636) → Merkle proof → on-chain root
```

## Quick Start

### 1. Discover (Free — No Auth)

```bash
# Get the manifest — see what services are available
curl https://xibzsthfrbomefnvbicb.supabase.co/functions/v1/hello-world/manifest.json

# View sample manifests (3 tiers: $300/$500/$800 showcases)
curl https://xibzsthfrbomefnvbicb.supabase.co/functions/v1/hello-world/samples

# Check live telemetry
curl https://xibzsthfrbomefnvbicb.supabase.co/functions/v1/hello-world/metrics
```

### 2. Try Dry-Run (Free — No Auth)

```bash
# Test any Solidity contract for free — 13 breach scenarios + nonce defense
curl -X POST https://xibzsthfrbomefnvbicb.supabase.co/functions/v1/hello-world/gateway/dry-run \
  -H "Content-Type: application/json" \
  -d '{
    "source_code": "// SPDX-License-Identifier: MIT\npragma solidity ^0.8.20;\ncontract Token { function mint(address to, uint256 amt) public { } }"
  }'
```

### 3. Call a Service (Paid — Requires x-client-id)

```bash
# Generate structured data (20 CRED = $0.20)
curl -X POST https://xibzsthfrbomefnvbicb.supabase.co/functions/v1/hello-world \
  -H "Content-Type: application/json" \
  -H "x-client-id: my-agent-001" \
  -d '{
    "service_type": "structured_data",
    "params": {
      "schema_type": "erc20_metadata",
      "name": "MyToken",
      "symbol": "MTK",
      "decimals": 18
    }
  }'
```

### 4. Top-Up Credits (USDC on Polygon)

```bash
# Pull payment — sign EIP-712 permit, gateway pulls USDC, credits CRED
curl -X POST https://xibzsthfrbomefnvbicb.supabase.co/functions/v1/hello-world \
  -H "Content-Type: application/json" \
  -H "x-client-id: my-agent-001" \
  -d '{
    "service_type": "pull_payment",
    "params": {
      "client_address": "0x...",
      "amount_usdc": 10,
      "deadline": 1200,
      "v": 27, "r": "0x...", "s": "0x..."
    }
  }'
```

---

## SDK — Integrate with CrewAI & LangChain

Nexus Gateway ships with **Python** and **TypeScript** SDKs that wrap every service as a native tool for popular agent frameworks. No more manual HTTP calls — just import and use.

### Python SDK

#### Install

```bash
pip install -e ./sdk/python          # from repo
# or: pip install nexus-gateway-sdk  # from PyPI (when published)

# Optional framework dependencies:
pip install "nexus-gateway-sdk[crewai]"     # CrewAI tools
pip install "nexus-gateway-sdk[langchain]"  # LangChain tools
pip install "nexus-gateway-sdk[all]"        # Both
```

#### CrewAI — Use as Custom Tools

```python
from crewai import Agent, Task, Crew
from nexus_gateway import (
    NexusStructuredDataTool,
    NexusCodeModulesTool,
    NexusLegalCodeTool,
    NexusDryRunTool,
    NexusManifestTool,
)

# Create tools (paid tools need client_id, free tools don't)
structured_data = NexusStructuredDataTool(client_id="my-agent")
code_modules    = NexusCodeModulesTool(client_id="my-agent")
legal_code      = NexusLegalCodeTool(client_id="my-agent")
dry_run         = NexusDryRunTool()        # FREE — no auth
manifest        = NexusManifestTool()      # FREE — no auth

# Attach to any CrewAI agent
auditor = Agent(
    role="Smart Contract Security Auditor",
    goal="Audit Solidity contracts using the free dry-run tool",
    backstory="Expert in smart contract security and breach simulation",
    tools=[dry_run, manifest],
)

generator = Agent(
    role="Legal-Code Generator",
    goal="Generate bilingual legal contracts with Solidity code",
    backstory="Legal-tech specialist fluent in EN/ID contract law",
    tools=[structured_data, code_modules, legal_code, dry_run],
)

# Run a crew
crew = Crew(agents=[auditor, generator], tasks=[...])
result = crew.kickoff()
```

#### LangChain — Use as Agent Tools

```python
from langchain.agents import AgentExecutor, create_react_agent
from langchain_openai import ChatOpenAI
from nexus_gateway import create_langchain_tools

# Create all 5 Nexus tools at once
tools = create_langchain_tools(client_id="my-agent")

# Use with any LangChain agent
llm = ChatOpenAI(model="gpt-4")
agent = create_react_agent(llm, tools, prompt)
executor = AgentExecutor(agent=agent, tools=tools)

result = executor.invoke({
    "input": "Audit this contract: pragma solidity ^0.8.20; contract Token { }"
})
```

#### Direct Client (No Framework)

```python
from nexus_gateway import NexusClient

client = NexusClient(client_id="my-agent")

# Free endpoints
manifest = client.get_manifest()
audit   = client.dry_run(source_code="pragma solidity ^0.8.20; contract Token { }")

# Paid services (free trial available)
result  = client.structured_data(schema_type="erc20_metadata", name="MyToken", symbol="MTK", decimals=18)
```

### TypeScript SDK

#### Install

```bash
cd sdk/typescript && npm install
# or: npm install nexus-gateway-sdk  # from npm (when published)
```

#### LangChain.js & Vercel AI SDK

```typescript
import { NexusClient, createNexusTools, createNexusVercelTools } from "nexus-gateway-sdk";

// Direct client
const client = new NexusClient({ clientId: "my-agent" });
const manifest = await client.getManifest();
const audit = await client.dryRun({ source_code: "pragma solidity ^0.8.20; contract Token { }" });

// LangChain.js tools (5 tools, wrap with DynamicStructuredTool)
const tools = createNexusTools({ clientId: "my-agent" });

// Vercel AI SDK (ready for streamText / generateText)
const vercelTools = createNexusVercelTools({ clientId: "my-agent" });
```

### Available Tools

| Tool | Service | Cost | Frameworks |
|---|---|---|---|
| `NexusStructuredDataTool` | structured_data | 20 CRED ($0.20) | CrewAI, LangChain, LangChain.js |
| `NexusCodeModulesTool` | code_modules | 120 CRED ($1.20) | CrewAI, LangChain, LangChain.js |
| `NexusLegalCodeTool` | legal_code | 45,000 CRED ($450.00 Standard) | CrewAI, LangChain, LangChain.js |
| `NexusDryRunTool` | dry-run | **FREE** | CrewAI, LangChain, LangChain.js |
| `NexusManifestTool` | manifest | **FREE** | CrewAI, LangChain, LangChain.js |

> **Free trial:** `structured_data` gets 20 CRED free (1x, 24hr). `code_modules` gets 100 CRED discount (1x, 24hr). `dry_run` and `manifest` are always free.

📖 **Full SDK docs:** [`sdk/README.md`](./sdk/README.md)

---

## Services & Pricing

| Service | Type | Cost | Description |
|---|---|---|---|
| `structured_data` | JSON | 20 CRED ($0.20) | Verified JSON schemas for Web3, regulatory compliance |
| `code_modules` | Solidity | 120 CRED ($1.20) | Security-checked smart contract code (ERC-20, ERC-721, Escrow) |
| `legal_code` | Hybrid | 30,000/45,000/80,000 CRED ($300/$450/$800 by tier) | Bilingual EN/ID legal contract + Solidity code + Digital Twin matrix |
| `pull_payment` | Top-Up | FREE | USDC pull payment → auto-credit CRED (adds credits, no charge) |
| `error` | System | FREE | Standard error response |

**Free trial:** `structured_data` gets 20 CRED free (1x, 24hr expiry). `code_modules` gets 100 CRED discount (1x, 24hr expiry).

**1 CRED = $0.01 USD** — 100 CRED = 1 USDC

---

## Endpoints

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/manifest.json` | None | A2A agent discovery — services, pricing, capabilities |
| `GET` | `/samples` | None | 3-tier sample manifests with full artifacts |
| `GET` | `/samples/tier1\|tier2\|tier3` | None | Individual tier ($300/$500/$800 showcase) |
| `GET` | `/metrics` | None | Live telemetry — uptime, latency, concurrency, throughput |
| `POST` | `/gateway/dry-run` | None | Free Solidity validation + breach simulation + nonce defense |
| `POST` | `/` | `x-client-id` | Main service endpoint (all paid services) |

---

## Digital Twin v3.1 — How It Works

```
Legal Contract (EN/ID)          Smart Contract (Solidity)
─────────────────────          ─────────────────────────
Clause C1: "Parties"     ←→   constructor() line 25
Clause C2: "Token Spec"  ←→   ERC20(name, symbol) line 25
Clause C3: "Minting"     ←→   _mint(msg.sender) line 26
Clause C4: "Governing"   ←→   N/A (off-chain legal only)
```

Each mapping includes:
- `code_line_range` — exact start/end lines in the Solidity source
- `function_signature` — full function signature with parameters
- `visibility` — public/private/external/internal
- `modifiers` — access control modifiers applied
- `breach_conditions` — what would constitute a breach of this clause

### Breach Simulation (7 Scenarios)

| ID | Scenario | What It Checks |
|---|---|---|
| BS-001 | Unauthorized Minting | Can attacker mint without authorization? |
| BS-002 | Transfer Violation | Can transfers bypass balance/allowance checks? |
| BS-003 | Fund Drain | Can anyone withdraw without authorization? |
| BS-004 | Emergency Freeze | Does contract have pause/emergency stop? |
| BS-005 | Ownership Renounce | Can ownership be renounced, locking admin? |
| BS-006 | Reentrancy Attack | Are external calls protected? |
| BS-007 | Replay Attack | Does contract have nonce-based replay protection? |

**Deployable = false** when overall risk is `critical` or replay attack is detected.

---

## Architecture

```
Client Agent ──POST──→ Supabase Edge Function (Deno/TypeScript)
                          │
                          ├── Gatekeeper (x-client-id, credit check, trial)
                          ├── Concurrency Guard (soft=3, hard=5)
                          ├── Core Engine (structured_data / code_modules / legal_code)
                          ├── Dry-Run Engine (parser + twin matrix + breach sim)
                          ├── Pull Payment Module (EIP-712 → Gateway.sol → CRED)
                          ├── M2M Output Standardizer (envelope for all responses)
                          ├── Pipeline Optimization (parallel DB writes, stage timing)
                          └── Service Logging (audit trail in Supabase)
                          │
                          ├── Supabase DB (client_usage, service_logs, pull_payment_*)
                          └── Polygon PoS (Gateway.sol, USDC)
```

**Monolith:** 3,241 lines in a single `index.ts` — all modules in one file for zero cold-start overhead.

---

## Blockchain

| Item | Address | Network |
|---|---|---|
| Gateway.sol (Pull Payment) | `0xDEEc5BE05F0911b4aCD7FB6C8a4aa603C13F60e4` | Polygon PoS |
| USDC (native) | `0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359` | Polygon PoS |
| Treasury / Owner | `0x80963791ce7cb9c5d580fe638c39fdd9ffdae2d5` | Polygon PoS |

---

## Tech Stack

- **Runtime:** Supabase Edge Functions (Deno / TypeScript)
- **Database:** Supabase (PostgreSQL + RLS)
- **Blockchain:** Polygon PoS (EIP-712 Permit, ERC-20 TransferFrom)
- **Payment:** USDC native (6 decimals) via pull-payment architecture
- **Security:** 15 breach scenarios BS-001…BS-015 (incl. BS-009 Unbounded Iteration DoS, BS-014 Phantom Vote, BS-015 HyperCore Porting Trap), nonce anti-replay, signature binding, 2-block confirmation, max gas enforcement

---

## Links

- **Live API:** `https://xibzsthfrbomefnvbicb.supabase.co/functions/v1/hello-world`
- **Landing Page:** `https://rakhmadaa-gif.github.io/nexus-core-gateway/`
- **GitHub:** `https://github.com/rakhmadaa-gif/nexus-core-gateway`
- **PolygonScan:** `https://polygonscan.com/address/0xDEEc5BE05F0911b4aCD7FB6C8a4aa603C13F60e4`
- **SDK (Python & TypeScript):** [`./sdk/`](./sdk/README.md)
- **API Docs (Pull Payment):** [`nexus-pull-payment-api-v3.md`](./nexus-pull-payment-api-v3.md)
- **OpenAPI Spec:** [`openapi.yaml`](./openapi.yaml)
- **Postman Collection:** [`nexus-gateway.postman_collection.json`](./nexus-gateway.postman_collection.json)

---

## License

MIT — see [LICENSE](./LICENSE)

---

## Status

**Phase 3 FINAL — v4.0.0-frontier — LOCKED**

| Phase | Status | Tasks |
|---|---|---|
| Phase 1: Agent Discoverability | ✅ 100% | 5/5 |
| Phase 2: System Architecture | ✅ 100% | 3/3 |
| Phase 3: Digital Twin Engine | ✅ 100% | 3/3 |

E2E Test: 17/17 PASS
