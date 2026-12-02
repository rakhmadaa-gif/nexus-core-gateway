-- Drop existing policies that were incorrectly applied
DROP POLICY IF EXISTS "Allow access own rules" ON cookie_jar_rules;
DROP POLICY IF EXISTS "Allow access own incidents" ON cookie_jar_incidents;

-- Enable RLS
ALTER TABLE cookie_jar_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE cookie_jar_incidents ENABLE ROW LEVEL SECURITY;

-- Set RLS to only allow service_role access
CREATE POLICY "Allow service_role full access" ON cookie_jar_rules
  FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE POLICY "Allow service_role full access" ON cookie_jar_incidents
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- Ensure public access is blocked
REVOKE ALL ON cookie_jar_rules FROM PUBLIC;
REVOKE ALL ON cookie_jar_incidents FROM PUBLIC;
