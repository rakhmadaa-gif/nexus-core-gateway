/**
 * DRAF: supabase/functions/m2m-repairer/index.ts
 * Fungsi: Entry point M2M Repairer, HMAC Security Gate, & Retry Orchestrator
 */

import { executeRepair } from "./engine.ts";

async function verifyInternalRequest(req: Request, body: string): Promise<boolean> {
  const signature = req.headers.get("X-Nexus-Internal-Signature");
  const timestamp = req.headers.get("X-Nexus-Timestamp");
  const secret = Deno.env.get("INTERNAL_SIGNING_SECRET");

  if (!signature || !timestamp || !secret) return false;
  if (Math.abs(Date.now() - parseInt(timestamp)) > 300000) return false;

  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(body + timestamp));
  const hex = Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, '0')).join('');
  
  return crypto.timingSafeEqual(encoder.encode(signature), encoder.encode(hex));
}

export async function handleRepairRequest(req: Request) {
  try {
    const body = await req.text();
    const isAuthorized = await verifyInternalRequest(req, body);
    
    if (!isAuthorized) {
      return new Response("Unauthorized", { status: 403 });
    }

    const { payload } = JSON.parse(body);
    const MAX_ATTEMPTS = 3;
    let result = { status: "FAIL", patch: null, summary: "Initial" };

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      result = await executeRepair(payload);
      
      if (result.status === "PASS") {
        return new Response(JSON.stringify({ ...result, attempt, settlement: "TRIGGER" }), { status: 200 });
      }
    }

    return new Response(JSON.stringify({ ...result, attempt: MAX_ATTEMPTS, settlement: "ABORT" }), { status: 200 });
  } catch (e) {
    return new Response(JSON.stringify({ status: "FAIL", summary: "Request processing error" }), { status: 500 });
  }
}
