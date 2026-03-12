import { NextResponse } from "next/server";
import { createRouteHandlerSupabase, isServerSupabaseConfigured } from "@/lib/supabase-server";

export async function GET() {
  if (!isServerSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured" },
      { status: 503 }
    );
  }

  const supabase = await createRouteHandlerSupabase();
  const { data, error } = await supabase.auth.getUser();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 401 });
  }

  return NextResponse.json({ user: data.user });
}
