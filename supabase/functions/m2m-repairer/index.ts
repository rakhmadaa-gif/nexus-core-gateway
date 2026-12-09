import { createClient } from "npm:@supabase/supabase-js@2";
import { executeRepair } from "./engine.ts";

// Supabase client (service role) untuk audit/write
const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
);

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

    const { incident_id, payload } = JSON.parse(body);

    // IDEMPOTENSI: Cek status dan data insiden di cookie_jar_incidents sebelum proses
    const { data: existing } = await supabase
      .from("cookie_jar_incidents")
      .select("status, max_price_usd, tier")
      .eq("incident_id", incident_id)
      .maybeSingle();

    if (existing?.status === "REPAIRED") {
        return new Response(JSON.stringify({ status: "ALREADY_REPAIRED" }), { status: 200 });
    }

    // Helper penentuan settled_amount_usd berdasarkan tier atau max_price_usd
    const getSettledAmount = (incData: any) => {
        if (incData?.max_price_usd && Number(incData.max_price_usd) > 0) {
            return Number(incData.max_price_usd);
        }
        const tierMap: Record<string, number> = {
            "T1": 0.05,
            "T2": 0.15,
            "T3": 0.35
        };
        return tierMap[incData?.tier] ?? 0.05;
    };

    const MAX_ATTEMPTS = 3;
    let result = { status: "FAIL", patch: null, summary: "Initial" };

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      result = await executeRepair(payload);
      
      if (result.status === "PASS") {
        // TULIS HASIL KE DB
        await supabase.from("cookie_jar_incidents").update({
            status: "REPAIRED",
            repair_patch: result.patch,
            repair_summary: result.summary,
            repair_attempts: attempt,
            payment_status: "SETTLED",
            settled_amount_usd: getSettledAmount(existing)
        }).eq("incident_id", incident_id);

        return new Response(JSON.stringify({ ...result, attempt, settlement: "TRIGGER" }), { status: 200 });
      }
    }

    // TULIS HASIL FAIL KE DB
    await supabase.from("cookie_jar_incidents").update({
        status: "FAILED_REPAIR",
        repair_summary: result.summary,
        repair_attempts: MAX_ATTEMPTS,
        payment_status: "ZERO_CHARGE",
        settled_amount_usd: 0
    }).eq("incident_id", incident_id);

    return new Response(JSON.stringify({ ...result, attempt: MAX_ATTEMPTS, settlement: "ABORT" }), { status: 200 });
  } catch (e) {
    return new Response(JSON.stringify({ status: "FAIL", summary: "Request processing error" }), { status: 500 });
  }
}
