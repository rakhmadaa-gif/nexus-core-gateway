/**
 * DRAF: supabase/functions/m2m-repairer/engine.ts
 * Fungsi: Core LLM Engine dengan Timeout, BYOK, & Parsing Ketat
 */

interface RepairResult {
  status: "PASS" | "FAIL";
  patch: string | null;
  summary: string;
}

export async function executeRepair(payload: any): Promise<RepairResult> {
  try {
    const rawResponse = await callLLMInternal(payload);
    const data = JSON.parse(rawResponse);

    if (
      typeof data.status === "string" &&
      (data.status === "PASS" || data.status === "FAIL") &&
      typeof data.summary === "string" &&
      (data.status === "FAIL" || 
        (data.status === "PASS" && typeof data.patch === "string" && data.patch.length > 0)
      ) &&
      (data.patch === null || typeof data.patch === "string")
    ) {
      return { status: data.status, patch: data.patch, summary: data.summary };
    }
    throw new Error("Malformed JSON or Invalid Schema");
  } catch (error) {
    return {
      status: "FAIL",
      patch: null,
      summary: `Engine Error: ${error instanceof Error ? error.message : "Unknown"}`,
    };
  }
}

async function callLLMInternal(payload: any): Promise<string> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), 10000); // 10s Hard timeout per attempt

  const response = await fetch(Deno.env.get("NEXUS_GATEWAY2")!, {
    method: "POST",
    headers: { 
      "Content-Type": "application/json",
      "X-Nexus-Service": "m2m-repairer"
    },
    body: JSON.stringify({
        model: "gemini-3.1-flash-lite",
        temperature: 0.1,
        payload: payload
    }),
    signal: controller.signal,
  });

  clearTimeout(id);
  if (!response.ok) throw new Error("Upstream Provider Error");
  return await response.text();
}
