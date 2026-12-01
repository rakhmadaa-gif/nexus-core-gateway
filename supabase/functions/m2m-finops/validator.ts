/**
 * DRAF: supabase/functions/m2m-finops/validator.ts
 * Fungsi: Evaluasi Margin Guard & Validasi Rule (FinOps Middleware)
 */

interface RuleConfig {
  tier_name: string;
  max_payload_lines: number;
  max_retry_attempts: number;
  target_price_usd: number;
  min_tier_margin_usd: number;
  max_token_cost_ratio: number;
}

export function evaluateMargin(payloadSize: number, rule: RuleConfig): { 
  allowed: boolean; 
  reason?: string 
} {
  if (payloadSize > rule.max_payload_lines) {
    return { allowed: false, reason: "Payload size exceeds limit" };
  }

  const estimatedTokenCost = (payloadSize * 0.0001); 
  const margin = rule.target_price_usd - estimatedTokenCost;
  const ratio = estimatedTokenCost / rule.target_price_usd;

  if (margin < rule.min_tier_margin_usd) {
    return { allowed: false, reason: "Margin violation: Below min_tier_margin_usd" };
  }

  if (ratio > rule.max_token_cost_ratio) {
    return { allowed: false, reason: "Margin violation: High token_cost_ratio" };
  }

  return { allowed: true };
}
