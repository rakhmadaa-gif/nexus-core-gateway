INSERT INTO cookie_jar_rules (client_id, max_daily_credits, current_spent, kill_switch_active, upsell_notified)
VALUES ('T1', 1000.00, 0.00, false, false)
ON CONFLICT (client_id) DO UPDATE SET
  max_daily_credits = EXCLUDED.max_daily_credits,
  kill_switch_active = EXCLUDED.kill_switch_active,
  updated_at = NOW();
