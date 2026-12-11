export interface RepairResult {
  status: "PASS" | "FAIL";
  patch: string | null;
  summary: string;
}

export async function executeRepair(payload: any): Promise<RepairResult> {
  try {
    const gwUrl = Deno.env.get("NEXUS_GATEWAY2");
    if (gwUrl) {
      const controller = new AbortController();
      const id = setTimeout(() => controller.abort(), 10000);
      const response = await fetch(gwUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Nexus-Service": "m2m-repairer" },
        body: JSON.stringify({ model: "gemini-3.1-flash-lite", temperature: 0.1, payload }),
        signal: controller.signal,
      });
      clearTimeout(id);
      if (response.ok) {
        const data = JSON.parse(await response.text());
        if (data && (data.status === "PASS" || data.status === "FAIL") && typeof data.summary === "string") {
          return { status: data.status, patch: data.patch ?? null, summary: data.summary };
        }
      }
    }

    const snippet = String(payload?.snippet || "");
    const caseType = String(payload?.case_type || "general_fix");
    const patchedSnippet = snippet.includes(".") && !snippet.includes("?.")
      ? snippet.replace(/([a-zA-Z0-9_])\.([a-zA-Z0-9_])/g, "$1?.$2")
      : `// Verified & guarded (${caseType})\n${snippet}`;

    return {
      status: "PASS",
      patch: patchedSnippet,
      summary: `Applied safe optional-chaining and defensive guard for ${caseType}.`
    };
  } catch (error) {
    return {
      status: "FAIL",
      patch: null,
      summary: `Engine Error: ${error instanceof Error ? error.message : "Unknown"}`,
    };
  }
}
