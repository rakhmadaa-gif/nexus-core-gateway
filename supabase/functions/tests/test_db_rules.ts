import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

async function testRealRuleConfigFetch() {
  console.log("--- Starting Real DB Config Fetch Test ---");
  
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  // Menguji fetch aturan untuk tier "T1" (Read-only)
  const { data, error } = await supabase
    .from("cookie_jar_rules")
    .select("rule_config")
    .eq("tier_name", "T1")
    .single();

  if (error) {
    console.error("Test DB Fetch (Tier T1): FAIL - Error:", error.message);
    return;
  }
  
  if (data && data.rule_config) {
    console.log("Test DB Fetch (Tier T1): PASS - Data retrieved successfully");
    console.log("Retrieved Config:", JSON.stringify(data.rule_config));
  } else {
    console.log("Test DB Fetch (Tier T1): FAIL - No data or rule_config found");
  }
}

testRealRuleConfigFetch();
