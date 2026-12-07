-- Add payment tracking columns to cookie_jar_incidents
ALTER TABLE cookie_jar_incidents
ADD COLUMN IF NOT EXISTS client_wallet TEXT,
ADD COLUMN IF NOT EXISTS payment_tx_hash TEXT,
ADD COLUMN IF NOT EXISTS idempotency_key TEXT UNIQUE,
ADD COLUMN IF NOT EXISTS max_price_usd NUMERIC(10, 2),
ADD COLUMN IF NOT EXISTS settled_amount_usd NUMERIC(10, 2),
ADD COLUMN IF NOT EXISTS payment_status TEXT DEFAULT 'PENDING' CHECK (payment_status IN ('PENDING', 'SETTLED', 'ZERO_CHARGE', 'FAILED'));

CREATE INDEX IF NOT EXISTS idx_cookie_jar_incidents_idempotency_key ON cookie_jar_incidents(idempotency_key);
