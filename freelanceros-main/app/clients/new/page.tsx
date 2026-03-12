"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient, getSupabaseConfigError } from "@/lib/supabase";
import { motion } from "framer-motion";
import PremiumBackdrop from "@/components/ui/premium-backdrop";

export default function NewClientPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const configError = getSupabaseConfigError();

  const [loading, setLoading] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(configError ?? null);

  const [form, setForm] = useState({
    client_name: "",
    client_email: "",
    work: "",
    amount: "",
    currency: "INR",
    due_date: "",
  });

  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getUser().then(({ data, error: authError }) => {
      if (authError?.message?.includes("Invalid Refresh Token")) {
        supabase.auth.signOut();
        router.push("/auth");
        return;
      }
      if (!data.user) {
        router.push("/auth");
      } else {
        setUserId(data.user.id);
      }
    });
  }, [router, supabase]);

  useEffect(() => {
    router.prefetch("/clients");
    router.prefetch("/dashboard");
  }, [router]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async () => {
    if (!supabase) {
      setError(configError ?? "Supabase is not configured.");
      return;
    }

    if (!userId) {
      setError("Please log in first.");
      return;
    }

    if (!form.client_name || !form.client_email || !form.work || !form.amount || !form.due_date) {
      setError("Please fill all fields.");
      return;
    }

    setError(null);
    setLoading(true);

    const { error: rpcError } = await supabase.rpc("create_client_and_deduct_credit", {
      p_user_id: userId,
      p_client_name: form.client_name,
      p_client_email: form.client_email,
      p_work: form.work,
      p_amount: Number(form.amount),
      p_currency: form.currency,
      p_due_date: form.due_date,
    });

    setLoading(false);

    if (rpcError) {
      setError(rpcError.message);
    } else {
      router.push("/clients");
    }
  };

  return (
    <div className="relative h-screen bg-black text-white flex items-center justify-center px-4 overflow-hidden">
      <PremiumBackdrop />
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="w-full max-w-lg rounded-3xl border border-white/10 bg-black/45 p-6 backdrop-blur-sm shadow-[0_20px_60px_rgba(0,0,0,0.55)]"
      >
        <h1 className="text-3xl font-light text-center mb-6">Add Client</h1>

        {error && <p className="mb-4 rounded-xl border border-amber-400/40 bg-amber-400/10 p-3 text-sm text-amber-200">{error}</p>}

        <div className="space-y-4">
          <input name="client_name" placeholder="Client Name" onChange={handleChange} className="w-full rounded-xl bg-black px-4 py-3" />

          <input name="client_email" placeholder="Client Email" onChange={handleChange} className="w-full rounded-xl bg-black px-4 py-3" />

          <input name="work" placeholder="Work Done" onChange={handleChange} className="w-full rounded-xl bg-black px-4 py-3" />

          <div className="flex gap-3">
            <select name="currency" onChange={handleChange} className="rounded-xl bg-black px-3 py-3">
              <option value="INR">INR</option>
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
            </select>

            <input
              name="amount"
              type="number"
              placeholder="Invoice Amount"
              onChange={handleChange}
              className="flex-1 rounded-xl bg-black px-4 py-3"
            />
          </div>

          <input name="due_date" type="date" onChange={handleChange} className="w-full rounded-xl bg-black px-4 py-3" />
        </div>

        <motion.button
          onClick={handleSubmit}
          disabled={loading || !!configError}
          whileHover={{ y: -2, scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="mt-6 mx-auto block relative overflow-hidden rounded-lg border border-emerald-300/40 bg-gradient-to-r from-emerald-400 via-emerald-300 to-cyan-300 px-4 py-2 text-sm text-black font-semibold shadow-[0_10px_24px_rgba(16,185,129,0.28)] transition disabled:opacity-60 before:absolute before:inset-0 before:-translate-x-full before:bg-gradient-to-r before:from-transparent before:via-white/60 before:to-transparent before:transition-transform before:duration-700 hover:before:translate-x-full hover:shadow-[0_16px_34px_rgba(16,185,129,0.45)]"
        >
          {loading ? "Saving..." : "Save Client - Use one credit ₿"}
        </motion.button>
      </motion.div>
    </div>
  );
}
