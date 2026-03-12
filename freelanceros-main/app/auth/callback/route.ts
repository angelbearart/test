import { NextRequest, NextResponse } from "next/server";
import { createRouteHandlerSupabase, isServerSupabaseConfigured } from "@/lib/supabase-server";

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");

  if (!isServerSupabaseConfigured()) {
    return NextResponse.redirect(new URL("/auth?error=supabase_not_configured", url.origin));
  }

  if (!code) {
    return NextResponse.redirect(new URL("/auth", url.origin));
  }

  const supabase = await createRouteHandlerSupabase();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(new URL("/auth/error", url.origin));
  }

  return NextResponse.redirect(new URL("/dashboard", url.origin));
}
