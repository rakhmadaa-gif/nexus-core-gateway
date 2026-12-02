/**
 * DRAF: supabase/functions/m2m-finops/index.ts
 * Fungsi: Entry point FinOps Guard, orchestrator sebelum m2m-repairer
 */

import { evaluateMargin } from "./validator.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
);

async function getRuleConfig(tier: string) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  
  try {
    const { data, error } = await supabase
      .from("cookie_jar_rules")
      .select("rule_config")
      .eq("tier_name", tier)
      .single()
      .abortSignal(controller.signal);

    clearTimeout(timeout);
    if (error || !data) return null;
    return data.rule_config;
  } catch (e) {
    clearTimeout(timeout);
    return null;
  }
}

async function logIncident(tier: string, reason: string, payloadSize: number) {
  // Fire-and-forget: tidak perlu await untuk tidak memblokir HTTP response
  supabase.from("cookie_jar_incidents").insert({
    tier,
    reason,
    payload_size: payloadSize,
    created_at: new Date().toISOString()
  }).catch(e => console.error("[LOG_ERROR]", e));
}

export async function handleFinOpsCheck(req: Request) {
  try {
    // 1. Validasi payload duluan
    const body = await req.json();
    const { tier, payloadSize } = body;

    if (!tier || typeof payloadSize !== 'number') {
      return new Response(JSON.stringify({ allowed: false, error: "Invalid request payload" }), { status: 400 });
    }

    // 2. Query DB dengan Timeout
    const rule = await getRuleConfig(tier);
    if (!rule) {
      return new Response(JSON.stringify({ allowed: false, error: "Rule configuration not found" }), { status: 404 });
    }

    const evaluation = evaluateMargin(payloadSize, rule);

    if (!evaluation.allowed) {
      // 3. Log insiden fire-and-forget
      logIncident(tier, evaluation.reason!, payloadSize);
      return new Response(JSON.stringify({ allowed: false, error: evaluation.reason }), { status: 403 });
    }

    return new Response(JSON.stringify({ allowed: true }));
  } catch (e) {
    return new Response(JSON.stringify({ allowed: false, error: "Internal processing error" }), { status: 500 });
  }
}
