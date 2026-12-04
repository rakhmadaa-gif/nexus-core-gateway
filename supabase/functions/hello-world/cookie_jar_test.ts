import { assertEquals } from "https://deno.land/std@0.192.0/testing/asserts.ts";
import { evaluateCookieJar, commitCookieJarSpend } from "./cookie_jar_guardian.ts";

class MockSupabase {
  private rules: Map<string, any> = new Map();
  private incidents: any[] = [];

  from(table: string) {
    const self = this;
    if (table === "cookie_jar_rules") {
      return {
        select: (_cols: string) => ({
          eq: (col: string, val: any) => ({
            single: async () => {
              if (col === "client_id" && self.rules.has(val)) {
                return { data: self.rules.get(val), error: null };
              }
              return { data: null, error: { message: "Not found" } };
            },
          }),
        }),
        insert: (record: any) => ({
          select: () => ({
            single: async () => {
              self.rules.set(record.client_id, record);
              return { data: record, error: null };
            },
          }),
        }),
        update: (fields: any) => ({
          eq: async (col: string, val: any) => {
            if (col === "client_id" && self.rules.has(val)) {
              const existing = self.rules.get(val);
              self.rules.set(val, { ...existing, ...fields });
              return { data: self.rules.get(val), error: null };
            }
            return { data: null, error: { message: "Not found" } };
          },
        }),
      };
    } else if (table === "cookie_jar_incidents") {
      return {
        insert: async (incident: any) => {
          self.incidents.push(incident);
          return { data: incident, error: null };
        },
      };
    }
    return {};
  }
}

Deno.test("Cookie-Jar Guardian - Normal Spend & Remaining Calculation", async () => {
  const db = new MockSupabase();
  const res = await evaluateCookieJar(db, "client_alpha", 20, "fitness_scan");
  assertEquals(res.allowed, true);
  assertEquals(res.remainingCredits, 80);
  assertEquals(res.headers["X-Cookie-Jar-Remaining"], "80.00");
});

Deno.test("Cookie-Jar Guardian - Hard Ceiling & Kill-Switch Tripped", async () => {
  const db = new MockSupabase();
  // Spend up to ceiling (100)
  await evaluateCookieJar(db, "client_beta", 100, "fitness_deep");
  
  // Next request should trip kill switch
  const res = await evaluateCookieJar(db, "client_beta", 10, "fitness_deep");
  assertEquals(res.allowed, false);
  assertEquals(res.statusCode, 402);
  assertEquals(res.errorCode, "COOKIE_JAR_EXHAUSTED");
  
  // Subsequent request should immediately return 429 kill-switch tripped
  const res2 = await evaluateCookieJar(db, "client_beta", 5, "fitness_deep");
  assertEquals(res2.allowed, false);
  assertEquals(res2.statusCode, 429);
  assertEquals(res2.errorCode, "KILL_SWITCH_TRIPPED");
});
