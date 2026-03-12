import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json(
    { error: "Not implemented. Use Supabase client directly." },
    { status: 501 }
  );
}
