/**
 * DRAF: supabase/functions/m2m-finops/index.ts
 * Fungsi: Entry point FinOps Guard, orchestrator sebelum m2m-repairer
 */

import { evaluateMargin } from "./validator.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

// Fungsi helper untuk mendapatkan client secara lazy
function getSupabase() {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );
}

async function getRuleConfig(supabase: any, tier: string) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4000);
  
  try {
    const { data, error } = await supabase
      .from("cookie_jar_rules")
      .select("rule_config")
      .eq("tier_name", tier)
      .maybeSingle()
      .abortSignal(controller.signal);

    if (error || !data) return null;
    return data.rule_config;
  } catch (e: any) {
    // Tangkap AbortError atau error jaringan dengan aman
    if (e?.name === "AbortError" || e?.message?.includes("aborted")) {
      console.error("[FINOPS_TIMEOUT] getRuleConfig aborted for tier:", tier);
    }
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function logIncident(supabase: any, tier: string, reason: string, payloadSize: number) {
  try {
    const promise = supabase.from("cookie_jar_incidents").insert({
      tier,
      reason,
      payload_size: payloadSize,
      created_at: new Date().toISOString()
    });

    if (typeof (EdgeRuntime as any) !== "undefined" && typeof (EdgeRuntime as any).waitUntil === "function") {
      (EdgeRuntime as any).waitUntil(promise.catch(e => console.error("[LOG_ERROR]", e)));
    } else {
      await promise.catch(e => console.error("[LOG_ERROR]", e));
    }
  } catch (_e) {
    // Abaikan error pada tingkat pembungkusan
  }
}

export async function handleFinOpsCheck(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    if (!body) {
      return new Response(JSON.stringify({ allowed: false, error: "Invalid JSON payload" }), { status: 400 });
    }

    const { tier, payloadSize } = body;
    if (!tier || typeof payloadSize !== 'number') {
      return new Response(JSON.stringify({ allowed: false, error: "Invalid request payload" }), { status: 400 });
    }

    const supabase = getSupabase();
    const rule = await getRuleConfig(supabase, tier);
    if (!rule) {
      return new Response(JSON.stringify({ allowed: false, error: "Rule configuration not found" }), { status: 404 });
    }

    const evaluation = evaluateMargin(payloadSize, rule);
    if (!evaluation.allowed) {
      logIncident(supabase, tier, evaluation.reason!, payloadSize);
      return new Response(JSON.stringify({ allowed: false, error: evaluation.reason }), { status: 403 });
    }

    return new Response(JSON.stringify({ allowed: true }), { status: 200 });
  } catch (_e) {
    return new Response(JSON.stringify({ allowed: false, error: "Internal processing error" }), { status: 500 });
  }
}

Deno.serve(handleFinOpsCheck);
