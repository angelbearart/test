import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

type VerifyPayload = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
  user_id: string;
  credits: number;
};

export async function POST(request: NextRequest) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const razorpaySecret = process.env.RAZORPAY_KEY_SECRET;
    const authHeader = request.headers.get("authorization");

    if (!supabaseUrl || !serviceRoleKey || !razorpaySecret) {
      return NextResponse.json(
        { error: "Server payment configuration is incomplete" },
        { status: 500 }
      );
    }

    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Missing auth token" }, { status: 401 });
    }

    const payload = (await request.json()) as VerifyPayload;
    if (
      !payload?.razorpay_order_id ||
      !payload?.razorpay_payment_id ||
      !payload?.razorpay_signature ||
      !payload?.user_id ||
      !payload?.credits
    ) {
      return NextResponse.json(
        { error: "Missing required payment fields" },
        { status: 400 }
      );
    }

    const token = authHeader.replace("Bearer ", "").trim();
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token);

    if (authError || !user || user.id !== payload.user_id) {
      return NextResponse.json({ error: "Invalid user token" }, { status: 401 });
    }

    const body = `${payload.razorpay_order_id}|${payload.razorpay_payment_id}`;
    const expected = crypto
      .createHmac("sha256", razorpaySecret)
      .update(body)
      .digest("hex");

    if (expected !== payload.razorpay_signature) {
      return NextResponse.json({ error: "Invalid Razorpay signature" }, { status: 401 });
    }

    const { error: insertError } = await supabase.from("processed_payments").insert({
      payment_id: payload.razorpay_payment_id,
      user_id: payload.user_id,
    });

    if (insertError) {
      // Unique violation => already processed payment (idempotent success)
      if ((insertError as { code?: string }).code === "23505") {
        return NextResponse.json(
          { ok: true, message: "Payment already processed" },
          { status: 200 }
        );
      }
      return NextResponse.json(
        { error: `Failed to record payment: ${insertError.message}` },
        { status: 400 }
      );
    }

    const { data: creditRow, error: creditReadError } = await supabase
      .from("credits")
      .select("balance")
      .eq("user_id", payload.user_id)
      .maybeSingle();

    if (creditReadError) {
      return NextResponse.json(
        { error: `Payment verified but credit lookup failed: ${creditReadError.message}` },
        { status: 400 }
      );
    }

    let creditError: { message: string } | null = null;

    if (!creditRow) {
      const { error } = await supabase.from("credits").insert({
        user_id: payload.user_id,
        balance: Number(payload.credits),
      });
      creditError = error;
    } else {
      const { error } = await supabase
        .from("credits")
        .update({ balance: Number(creditRow.balance || 0) + Number(payload.credits) })
        .eq("user_id", payload.user_id);
      creditError = error;
    }

    if (creditError) {
      return NextResponse.json(
        { error: `Payment verified but credit update failed: ${creditError.message}` },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true, message: "Payment verified" }, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to verify payment" },
      { status: 500 }
    );
  }
}
