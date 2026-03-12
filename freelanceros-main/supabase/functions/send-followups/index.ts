import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Resend } from "https://esm.sh/resend";
import { checkRateLimit } from "../_shared/rateLimiter.ts";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
);

const resend = new Resend(Deno.env.get("RESEND_API_KEY")!);

const TWO_DAYS_MS = 2 * 24 * 60 * 60 * 1000;
const ONE_DAY_SECONDS = 24 * 60 * 60;

type Tone = "polite" | "firm" | "final";

function getToneByAttempt(attempt: number): Tone {
  if (attempt <= 1) return "polite";
  if (attempt === 2) return "firm";
  return "final";
}

function getSubject(tone: Tone) {
  if (tone === "polite") return "Friendly reminder - Invoice pending";
  if (tone === "firm") return "Invoice follow-up - Action requested";
  return "Final reminder - Invoice overdue";
}

function buildEmailText(input: {
  tone: Tone;
  clientName: string;
  work: string;
  amount: number;
  currency: string;
  freelancerName: string;
  paymentLine: string;
}) {
  const money = `${input.currency} ${Number(input.amount).toLocaleString("en-IN")}`;

  if (input.tone === "polite") {
    return `Hi ${input.clientName},

Hope you are doing well.

Just a gentle reminder regarding the pending invoice of ${money} for ${input.work}.

${input.paymentLine}

Please let me know if you need anything from my side.

Thanks,
${input.freelancerName}`;
  }

  if (input.tone === "firm") {
    return `Hi ${input.clientName},

Following up on the pending invoice of ${money} for ${input.work}.

Could you please confirm the payment status today?

${input.paymentLine}

Regards,
${input.freelancerName}`;
  }

  return `Hi ${input.clientName},

This is a final reminder regarding the overdue invoice of ${money} for ${input.work}.

Please treat this as urgent and confirm the payment status.

${input.paymentLine}

Regards,
${input.freelancerName}`;
}

serve(async () => {
  const now = new Date();
  const today = now.toISOString().slice(0, 10);

  // Only clients whose due date has already been crossed.
  const { data: clients, error } = await supabase
    .from("clients")
    .select("id,user_id,client_name,client_email,work,amount,currency,due_date,paid")
    .eq("paid", false)
    .lt("due_date", today);

  if (error) {
    console.error(error);
    return new Response("Failed to fetch clients", { status: 500 });
  }

  const userIds = Array.from(new Set((clients ?? []).map((c) => c.user_id)));

  const { data: profiles } = await supabase
    .from("profiles")
    .select("user_id,name,sender_email,payment_link,reminders_enabled")
    .in("user_id", userIds);

  const profileMap = new Map((profiles ?? []).map((p) => [p.user_id, p]));

  for (const client of clients ?? []) {
    const profile = profileMap.get(client.user_id);
    if (profile?.reminders_enabled === false) continue;

    const { data: latestLog } = await supabase
      .from("email_logs")
      .select("sent_at,attempt_number")
      .eq("client_id", client.id)
      .order("sent_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (latestLog?.sent_at) {
      const lastSentAt = new Date(latestLog.sent_at).getTime();
      if (now.getTime() - lastSentAt < TWO_DAYS_MS) {
        continue;
      }
    }

    const allowedDaily = await checkRateLimit(
      `user:${client.user_id}:daily`,
      20,
      ONE_DAY_SECONDS
    );
    if (!allowedDaily) continue;

    const allowedClient = await checkRateLimit(
      `client:${client.id}`,
      1,
      2 * 24 * 60 * 60
    );
    if (!allowedClient) continue;

    // Try credit consumption. If RPC is missing in a given environment, continue safely.
    let creditAllowed = true;
    const { data: creditOk, error: creditErr } = await supabase.rpc(
      "consume_credit_for_client",
      { p_client_id: client.id }
    );
    if (creditErr) {
      console.error("consume_credit_for_client RPC failed", creditErr.message);
    } else if (creditOk === false) {
      creditAllowed = false;
    }

    if (!creditAllowed) continue;

    const attempt = Number(latestLog?.attempt_number ?? 0) + 1;
    const tone = getToneByAttempt(attempt);

    const freelancerName = profile?.name ?? "Freelancer";
    const paymentLine = profile?.payment_link
      ? `Payment link: ${profile.payment_link}`
      : "Please pay via the previously shared payment method.";

    const from = profile?.sender_email
      ? `${freelancerName} <${profile.sender_email}>`
      : "FreelancerOS <no-reply@freelanceros.com>";

    const text = buildEmailText({
      tone,
      clientName: client.client_name,
      work: client.work,
      amount: Number(client.amount),
      currency: client.currency ?? "INR",
      freelancerName,
      paymentLine,
    });

    const sendResult = await resend.emails.send({
      from,
      to: client.client_email,
      subject: getSubject(tone),
      text,
      replyTo: profile?.sender_email ?? undefined,
    });

    if (sendResult.error) {
      console.error(sendResult.error);
      continue;
    }

    await supabase.from("email_logs").insert({
      client_id: client.id,
      user_id: client.user_id,
      sent_at: new Date().toISOString(),
      attempt_number: attempt,
      tone,
    });
  }

  return new Response("Follow-ups sent successfully", { status: 200 });
});
