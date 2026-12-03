-- Seed initial test rules for cookie_jar_rules (safe against duplicates via ON CONFLICT)
INSERT INTO cookie_jar_rules (tier_name, rule_config, created_at)
VALUES (
  'T1',
  '{
    "tier_name": "T1",
    "max_payload_lines": 1000,
    "max_retry_attempts": 3,
    "target_price_usd": 0.50,
    "min_tier_margin_usd": 0.05,
    "max_token_cost_ratio": 0.20
  }'::jsonb,
  NOW()
)
ON CONFLICT (tier_name) DO UPDATE 
SET rule_config = EXCLUDED.rule_config;
