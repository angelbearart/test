import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders, handlePreflight } from "../_shared/cors.ts";

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return handlePreflight(req);
  }

  try {
    const origin = req.headers.get("origin");
    const headers = corsHeaders(origin);
    if (!headers["Access-Control-Allow-Origin"]) {
      return new Response("Forbidden", { status: 403 });
    }

    // ✅ Use SERVICE ROLE KEY for verification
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

    // 🔐 Verify user from JWT
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return new Response("Unauthorized", {
        status: 401,
        headers,
      });
    }

    const { amount, credits } = await req.json();

    const keyId = Deno.env.get("RAZORPAY_KEY_ID");
    const keySecret = Deno.env.get("RAZORPAY_KEY_SECRET");

    if (!keyId || !keySecret) {
      return new Response("Server misconfigured", {
        status: 500,
        headers,
      });
    }

    const auth = btoa(`${keyId}:${keySecret}`);

    const orderRes = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: amount * 100,
        currency: "INR",
        receipt: `credits_${credits}_${user.id}`,
        notes: {
          user_id: user.id,
          credits: String(credits),
        },
      }),
    });

    if (!orderRes.ok) {
      return new Response("Failed to create order", {
        status: 500,
        headers,
      });
    }

    const order = await orderRes.json();

    return new Response(
      JSON.stringify({
        order_id: order.id,
        key: keyId,
        amount: order.amount,
        credits,
      }),
      {
        status: 200,
        headers: { ...headers, "Content-Type": "application/json" },
      }
    );
  } catch {
    return new Response("Internal server error", {
      status: 500,
      headers: corsHeaders(req.headers.get("origin")),
    });
  }
});
