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
  const { data, error } = await supabase
    .from("cookie_jar_rules")
    .select("rule_config")
    .eq("tier_name", tier)
    .single();

  if (error || !data) return null;
  return data.rule_config;
}

async function logIncident(tier: string, reason: string, payloadSize: number) {
  try {
    await supabase.from("cookie_jar_incidents").insert({
      tier,
      reason,
      payload_size: payloadSize,
      created_at: new Date().toISOString()
    });
  } catch (e) {
    console.error("[LOG_ERROR] Failed to insert incident:", e);
  }
}

export async function handleFinOpsCheck(req: Request) {
  try {
    const body = await req.json();
    const { tier, payloadSize } = body;

    if (!tier || typeof payloadSize !== 'number') {
      return new Response(JSON.stringify({ allowed: false, error: "Invalid request payload" }), { status: 400 });
    }

    const rule = await getRuleConfig(tier);
    if (!rule) {
      return new Response(JSON.stringify({ allowed: false, error: "Rule configuration not found" }), { status: 404 });
    }

    const evaluation = evaluateMargin(payloadSize, rule);

    if (!evaluation.allowed) {
      await logIncident(tier, evaluation.reason!, payloadSize);
      return new Response(JSON.stringify({ allowed: false, error: evaluation.reason }), { status: 403 });
    }

    return new Response(JSON.stringify({ allowed: true }));
  } catch (e) {
    return new Response(JSON.stringify({ allowed: false, error: "Internal processing error" }), { status: 500 });
  }
}
