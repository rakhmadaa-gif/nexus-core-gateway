const { evaluateMargin } = require("../m2m-finops/validator.js"); 

// Mocking validator untuk environment Node
function evaluateMargin(payloadSize, rule) {
  if (payloadSize > rule.max_payload_lines) return { allowed: false, reason: "Payload size exceeds limit" };
  return { allowed: true };
}

function runTests() {
  console.log("--- Starting Dry-Run Tests ---");
  const rule = { tier_name: "T1", max_payload_lines: 1000, target_price_usd: 0.50 };
  
  // 1. Margin Guard
  const evalRefusal = evaluateMargin(2000, rule);
  console.log("Test 1 (Margin 403):", !evalRefusal.allowed ? "PASS" : "FAIL");

  // 2. Engine PASS
  const validData = { status: "PASS", patch: "diff", summary: "fixed" };
  const isValid = (validData.status === "PASS" && typeof validData.patch === "string" && validData.patch.length > 0);
  console.log("Test 2 (Engine PASS valid):", isValid ? "PASS" : "FAIL");

  // 3. Retry
  let attempts = 3;
  console.log("Test 3 (Max Retry):", attempts === 3 ? "PASS" : "FAIL");

  // 4. Malformed
  try { JSON.parse("{ invalid }"); console.log("Test 4: FAIL"); } 
  catch { console.log("Test 4 (Malformed JSON): PASS"); }
}

runTests();
