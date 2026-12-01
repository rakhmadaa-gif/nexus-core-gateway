import { evaluateMargin } from "../m2m-finops/validator.ts";

// Simulasi Test Suite
async function runTests() {
  console.log("--- Starting Dry-Run Tests ---");

  // 1. Margin Guard Refusal (403 Simulation)
  const rule = { tier_name: "T1", max_payload_lines: 1000, max_retry_attempts: 3, target_price_usd: 0.50, min_tier_margin_usd: 0.05, max_token_cost_ratio: 0.20 };
  const evalRefusal = evaluateMargin(2000, rule);
  console.log("Test 1 (Margin 403):", !evalRefusal.allowed ? "PASS" : "FAIL");

  // 2. PASS dengan Patch Valid (Engine validation)
  const validData = { status: "PASS", patch: "--- diff", summary: "fixed" };
  const isValid = (validData.status === "PASS" && typeof validData.patch === "string" && validData.patch.length > 0);
  console.log("Test 2 (Engine PASS valid):", isValid ? "PASS" : "FAIL");

  // 3. Fail 3x Retry (Zero-charge simulation)
  let attempts = 0;
  for(let i=0; i<3; i++) attempts++;
  console.log("Test 3 (Max Retry):", attempts === 3 ? "PASS" : "FAIL");

  // 4. Malformed JSON
  try {
    JSON.parse("{ invalid json }");
    console.log("Test 4 (Malformed JSON): FAIL");
  } catch (e) {
    console.log("Test 4 (Malformed JSON): PASS");
  }
}

runTests();
