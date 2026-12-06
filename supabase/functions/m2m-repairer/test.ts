/**
 * TEST: supabase/functions/m2m-repairer/test.ts
 * Unit test untuk verifikasi HMAC, parsing, dan retry/settlement flow m2m-repairer.
 */

import { handleRepairRequest } from "./index.ts";
import { executeRepair } from "./engine.ts";

// Test suite sederhana menggunakan Deno.test
Deno.test("M2M Repairer - Unauthorized Request (Missing/Invalid Signature)", async () => {
  const req = new Request("https://example.com/repair", {
    method: "POST",
    body: JSON.stringify({ payload: { case_type: "esm_cjs_mismatch" } })
  });

  const res = await handleRepairRequest(req);
  if (res.status !== 403) {
    throw new Error(`Expected status 403, got ${res.status}`);
  }
});

Deno.test("M2M Repairer Engine - Schema validation guard", async () => {
  // Mocking fetch or verifying executeRepair with invalid data structures
  const result = await executeRepair({ invalid: true });
  if (result.status !== "FAIL") {
    throw new Error(`Expected FAIL on invalid payload/mock, got ${result.status}`);
  }
});
