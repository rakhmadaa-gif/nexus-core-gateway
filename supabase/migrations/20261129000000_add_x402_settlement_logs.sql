-- Perubahan Skema: Penambahan tabel log x402
CREATE TABLE IF NOT EXISTS x402_settlement_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id TEXT,
    event_type TEXT NOT NULL,
    error_code TEXT,
    meta_context JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS untuk tabel log
ALTER TABLE x402_settlement_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow service_role full access" ON x402_settlement_logs
  FOR ALL TO service_role USING (true) WITH CHECK (true);
