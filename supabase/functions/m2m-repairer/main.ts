import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { handleRepairRequest } from "./index.ts";

serve(async (req) => {
  if (req.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }
  return await handleRepairRequest(req);
});
