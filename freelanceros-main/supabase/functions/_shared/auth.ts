import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { ENV } from "./env.ts";

export async function requireUser(req: Request) {
  const authHeader = req.headers.get("authorization");
  if (!authHeader) return null;

  const supabase = createClient(
    ENV.SUPABASE_URL,
    ENV.SERVICE_ROLE_KEY
  );

  const jwt = authHeader.replace("Bearer ", "");

  const { data, error } = await supabase.auth.getUser(jwt);
  if (error || !data?.user) return null;

  return data.user;
}

type AdminCheckUser = {
  app_metadata?: {
    role?: string;
  };
} | null;

export function requireAdmin(user: AdminCheckUser) {
  return user?.app_metadata?.role === "admin";
}
