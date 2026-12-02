/**
 * DRAF: supabase/functions/m2m-finops/index.ts
 * Fungsi: Entry point FinOps Guard, orchestrator sebelum m2m-repairer
 */

import { evaluateMargin } from "./validator.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
);

async function getRuleConfig(tier: string) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4000);
  
  try {
    const { data, error } = await supabase
      .from("cookie_jar_rules")
      .select("rule_config")
      .eq("tier_name", tier)
      .single()
      .abortSignal(controller.signal);

    if (error || !data) return null;
    return data.rule_config;
  } catch (_e) {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

function logIncident(tier: string, reason: string, payloadSize: number) {
  try {
    const promise = supabase.from("cookie_jar_incidents").insert({
      tier,
      reason,
      payload_size: payloadSize,
      created_at: new Date().toISOString()
    });

    if (typeof (EdgeRuntime as any) !== "undefined" && typeof (EdgeRuntime as any).waitUntil === "function") {
      (EdgeRuntime as any).waitUntil(promise);
    } else {
      promise.catch(() => {});
    }
  } catch (_e) {
    // Abaikan error logging
  }
}

export async function handleFinOpsCheck(req: Request) {
  let tier: string | undefined;
  let payloadSize: number | undefined;

  try {
    const body = await req.json().catch(() => null);
    if (!body) {
      return new Response(JSON.stringify({ allowed: false, error: "Invalid JSON payload" }), { status: 400 });
    }

    tier = body.tier;
    payloadSize = body.payloadSize;

    if (!tier || typeof payloadSize !== 'number') {
      return new Response(JSON.stringify({ allowed: false, error: "Invalid request payload" }), { status: 400 });
    }

    const rule = await getRuleConfig(tier);
    if (!rule) {
      return new Response(JSON.stringify({ allowed: false, error: "Rule configuration not found" }), { status: 404 });
    }

    const evaluation = evaluateMargin(payloadSize, rule);

    if (!evaluation.allowed) {
      // Tanpa await agar tidak memblokir response HTTP
      logIncident(tier, evaluation.reason!, payloadSize);
      return new Response(JSON.stringify({ allowed: false, error: evaluation.reason }), { status: 403 });
    }

    return new Response(JSON.stringify({ allowed: true }), { status: 200 });
  } catch (_e) {
    return new Response(JSON.stringify({ allowed: false, error: "Internal processing error" }), { status: 500 });
  }
}
