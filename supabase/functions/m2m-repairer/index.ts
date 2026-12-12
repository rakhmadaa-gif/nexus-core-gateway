import { executeRepair } from "./engine.ts";

function timingSafeEqualStr(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function verifyInternalRequest(req: Request, body: string): Promise<boolean> {
  const signature = req.headers.get("X-Nexus-Internal-Signature");
  const timestamp = req.headers.get("X-Nexus-Timestamp");
  const secret = Deno.env.get("INTERNAL_SIGNING_SECRET");

  if (!signature || !timestamp || !secret) return false;
  if (Math.abs(Date.now() - parseInt(timestamp, 10)) > 300000) return false;

  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(body + timestamp));
  const hex = Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");

  return timingSafeEqualStr(signature, hex);
}

async function sbRest(path: string, method: string, body?: unknown) {
  const sbUrl = Deno.env.get("SUPABASE_URL");
  const sbKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!sbUrl || !sbKey) return null;
  const res = await fetch(`${sbUrl}/rest/v1/${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      "apikey": sbKey,
      "Authorization": `Bearer ${sbKey}`,
      "Prefer": "return=representation",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) return null;
  return await res.json().catch(() => null);
}

export async function handleRepairRequest(req: Request): Promise<Response> {
  try {
    const body = await req.text();
    const isAuthorized = await verifyInternalRequest(req, body);

    if (!isAuthorized) {
      return new Response(JSON.stringify({ status: "FAIL", error: "Unauthorized" }), {
        status: 403,
        headers: { "Content-Type": "application/json" },
      });
    }

    const { incident_id, payload } = JSON.parse(body);

    const existingRows = await sbRest(`cookie_jar_incidents?id=eq.${encodeURIComponent(incident_id)}&select=*`, "GET");
    const existing = Array.isArray(existingRows) && existingRows.length > 0 ? existingRows[0] : null;

    if (existing?.status === "REPAIRED") {
      return new Response(JSON.stringify({ status: "ALREADY_REPAIRED" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }

    const tierMap: Record<string, number> = { T1: 0.05, T2: 0.15, T3: 0.35 };
    const settledAmount = existing?.max_price_usd && Number(existing.max_price_usd) > 0
      ? Number(existing.max_price_usd)
      : (tierMap[existing?.tier] ?? 0.05);

    const MAX_ATTEMPTS = 3;
    let result: any = { status: "FAIL", patch: null, summary: "Initial" };

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      result = await executeRepair(payload);
      if (result.status === "PASS") {
        await sbRest(`cookie_jar_incidents?id=eq.${encodeURIComponent(incident_id)}`, "PATCH", {
          status: "REPAIRED",
          repair_patch: result.patch,
          repair_summary: result.summary,
          repair_attempts: attempt,
          payment_status: "SETTLED",
          settled_amount_usd: settledAmount,
        });
        return new Response(JSON.stringify({ ...result, attempt, settlement: "TRIGGER" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
    }

    await sbRest(`cookie_jar_incidents?id=eq.${encodeURIComponent(incident_id)}`, "PATCH", {
      status: "FAILED_REPAIR",
      repair_summary: result.summary,
      repair_attempts: MAX_ATTEMPTS,
      payment_status: "ZERO_CHARGE",
      settled_amount_usd: 0,
    });

    return new Response(JSON.stringify({ ...result, attempt: MAX_ATTEMPTS, settlement: "ABORT" }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ status: "FAIL", summary: `Request processing error: ${err instanceof Error ? err.message : String(err)}` }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}

Deno.serve(handleRepairRequest);
