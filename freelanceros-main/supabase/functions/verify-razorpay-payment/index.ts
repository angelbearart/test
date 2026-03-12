import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import crypto from "node:crypto";
import { corsHeaders, handlePreflight } from "../_shared/cors.ts";

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return handlePreflight(req);
  }

  const origin = req.headers.get("origin");
  const headers = corsHeaders(origin);
  if (!headers["Access-Control-Allow-Origin"]) {
    return new Response("Forbidden", { status: 403 });
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    {
      global: {
        headers: {
          Authorization: req.headers.get("Authorization") ?? "",
        },
      },
    }
  );

  const {
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
    user_id,
    credits,
  } = await req.json();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user || user.id !== user_id) {
    return new Response("Unauthorized", {
      status: 401,
      headers,
    });
  }

  const secret = Deno.env.get("RAZORPAY_KEY_SECRET")!;

  const body = `${razorpay_order_id}|${razorpay_payment_id}`;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(body)
    .digest("hex");

  if (expected !== razorpay_signature) {
    return new Response("Invalid signature", { status: 401, headers });
  }

  const { error: insertError } = await supabase
    .from("processed_payments")
    .insert({
      payment_id: razorpay_payment_id,
      user_id,
    });

  if (!insertError) {
    await supabase.rpc("dev_add_credits", {
      uid: user_id,
      qty: credits,
    });
  }

  return new Response("Payment verified", { status: 200, headers });
});
