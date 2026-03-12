import { redirect } from "next/navigation";
import { createServerSupabase, isServerSupabaseConfigured } from "@/lib/supabase-server";
import BillingClient from "./BillingClient";

export default async function BillingPage() {
  if (!isServerSupabaseConfigured()) {
    return <BillingClient />;
  }

  const supabase = await createServerSupabase();
  const { data } = await supabase.auth.getSession();

  // If no session, boot them to the auth page
  if (!data.session) {
    redirect("/auth");
  }

  return <BillingClient />;
}