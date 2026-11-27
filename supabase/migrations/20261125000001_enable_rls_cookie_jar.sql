-- Drop existing policies
DROP POLICY IF EXISTS "Allow access own rules" ON cookie_jar_rules;
DROP POLICY IF EXISTS "Allow access own incidents" ON cookie_jar_incidents;

-- Set RLS to only allow service_role access (the most secure path for backend-only M2M logic)
CREATE POLICY "Allow service_role full access" ON cookie_jar_rules
  FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE POLICY "Allow service_role full access" ON cookie_jar_incidents
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- Block public access (PostgREST anon/authenticated users)
REVOKE ALL ON cookie_jar_rules FROM anon, authenticated;
REVOKE ALL ON cookie_jar_incidents FROM anon, authenticated;
