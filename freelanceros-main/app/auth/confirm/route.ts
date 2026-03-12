import { NextRequest } from "next/server";
import { redirect } from "next/navigation";
import { createRouteHandlerSupabase, isServerSupabaseConfigured } from "@/lib/supabase-server";
import type { EmailOtpType } from "@supabase/supabase-js";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);

  const token_hash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = searchParams.get("next") ?? "/dashboard";

  if (!isServerSupabaseConfigured()) {
    redirect("/auth?error=supabase_not_configured");
  }

  if (!token_hash || !type) {
    redirect("/auth/error");
  }

  const supabase = await createRouteHandlerSupabase();

  const { error } = await supabase.auth.verifyOtp({
    type,
    token_hash,
  });

  if (error) {
    redirect("/auth/error");
  }

  redirect(next);
}
