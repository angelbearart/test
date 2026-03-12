import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { ENV } from "../_shared/env.ts";
import { log } from "../_shared/logger.ts";
import { handleError } from "../_shared/errors.ts";

const supabase = createClient(
  ENV.SUPABASE_URL,
  ENV.SERVICE_ROLE_KEY
);

async function verifySignature(
  body: string,
  signature: string,
  secret: string
) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const mac = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(body)
  );

  const expected = Array.from(new Uint8Array(mac))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  return expected === signature;
}

serve(async (req) => {
  try {
    const signature = req.headers.get("x-razorpay-signature");
    if (!signature) {
      return new Response("Unauthorized", { status: 401 });
    }

    const body = await req.text();
    const secret = Deno.env.get("RAZORPAY_WEBHOOK_SECRET")!;

    const valid = await verifySignature(body, signature, secret);
    if (!valid) {
      log("warn", "Invalid Razorpay webhook signature");
      return new Response("Invalid signature", { status: 401 });
    }

    const event = JSON.parse(body);

    // We only care about captured payments
    if (event.event !== "payment.captured") {
      return new Response("Ignored", { status: 200 });
    }

    const payment = event.payload.payment.entity;
    const notes = payment.notes ?? {};

    const userId = notes.user_id;
    const credits = Number(notes.credits);

    if (!userId || !credits) {
      log("error", "Missing payment metadata", { notes });
      return new Response("Bad request", { status: 400 });
    }

    const { error: insertError } = await supabase
      .from("processed_payments")
      .insert({
        payment_id: payment.id,
        user_id: userId,
      });

    if (insertError) {
      return new Response("Already processed", { status: 200 });
    }

    await supabase.rpc("dev_add_credits", {
      uid: userId,
      qty: credits,
    });

    return new Response("OK", { status: 200 });
  } catch (err) {
    return handleError(err, "razorpay_webhook");
  }
});
