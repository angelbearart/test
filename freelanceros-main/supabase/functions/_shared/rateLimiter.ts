import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { ENV } from "./env.ts";

const supabase = createClient(
  ENV.SUPABASE_URL,
  ENV.SERVICE_ROLE_KEY
);

export async function checkRateLimit(
  key: string,
  limit: number,
  windowSeconds: number
) {
  const now = new Date();
  const windowStart = new Date(now.getTime() - windowSeconds * 1000);

  const { count } = await supabase
    .from("rate_limits")
    .select("*", { count: "exact", head: true })
    .eq("key", key)
    .gte("created_at", windowStart.toISOString());

  if ((count ?? 0) >= limit) {
    return false;
  }

  await supabase.from("rate_limits").insert({ key });

  return true;
}
