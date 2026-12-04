ALTER TABLE cookie_jar_rules
  ALTER COLUMN client_id DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS tier_name TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS rule_config JSONB,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();

ALTER TABLE cookie_jar_incidents
  ALTER COLUMN client_id DROP NOT NULL,
  ALTER COLUMN spent_at_trigger DROP NOT NULL,
  ALTER COLUMN ceiling_limit DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS tier TEXT,
  ADD COLUMN IF NOT EXISTS payload_size NUMERIC,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();

INSERT INTO cookie_jar_rules (client_id, tier_name, rule_config, max_daily_credits, current_spent, kill_switch_active, upsell_notified)
VALUES (
  'T1',
  'T1',
  '{"tier_name":"T1","max_payload_lines":5000,"max_retry_attempts":3,"target_price_usd":1.0,"min_tier_margin_usd":0.2,"max_token_cost_ratio":0.8}'::jsonb,
  1000.00,
  0.00,
  false,
  false
)
ON CONFLICT (client_id) DO UPDATE SET
  tier_name = EXCLUDED.tier_name,
  rule_config = EXCLUDED.rule_config,
  updated_at = NOW();
