"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient, getSupabaseConfigError } from "@/lib/supabase";
import { motion } from "framer-motion";
import { StarButton } from "@/components/ui/star-button";
import { HoverGlowButton } from "@/components/ui/hover-glow-button";
import PremiumBackdrop from "@/components/ui/premium-backdrop";

type Client = {
  id: string;
  client_name: string;
  client_email: string;
  work: string;
  amount: number;
  due_date: string;
  created_at: string;
  paid: boolean;
};

export default function ClientsPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const configError = getSupabaseConfigError();

  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [freelancerName, setFreelancerName] = useState("there");
  const [actionId, setActionId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!supabase) {
      setError(configError ?? "Supabase is not configured.");
      setLoading(false);
      return;
    }

    const { data: auth, error: authError } = await supabase.auth.getUser();

    if (authError?.message?.includes("Invalid Refresh Token")) {
      await supabase.auth.signOut();
      router.push("/auth");
      return;
    }

    if (!auth.user) {
      router.push("/auth");
      return;
    }

    if (auth.user.user_metadata?.name) {
      setFreelancerName(auth.user.user_metadata.name as string);
    }

    const { data, error: clientsError } = await supabase
      .from("clients")
      .select("*")
      .order("created_at", { ascending: false });

    if (clientsError) {
      setError(clientsError.message);
    }

    if (data) setClients(data);
    setLoading(false);
  }, [configError, router, supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadData();
  }, [loadData]);

  useEffect(() => {
    router.prefetch("/clients/new");
    router.prefetch("/dashboard");
  }, [router]);

  async function markPaid(id: string) {
    if (!supabase) {
      setError(configError ?? "Supabase is not configured.");
      return;
    }

    setActionId(id);

    const { error: updateError } = await supabase
      .from("clients")
      .update({ paid: true, status: "paid" })
      .eq("id", id);

    setActionId(null);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setClients((prev) => prev.map((c) => (c.id === id ? { ...c, paid: true } : c)));
  }

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  return (
    <div className="relative h-screen bg-black text-white flex flex-col overflow-hidden">
      <PremiumBackdrop />
      <div className="flex-1 px-4 py-4 pb-24 overflow-hidden">
        <div className="max-w-7xl mx-auto h-full relative rounded-3xl border border-white/10 bg-black/35 p-4 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="mb-4"
          >
            <h1 className="text-3xl font-light">Hey {freelancerName},</h1>
            <p className="mt-2 text-slate-400 max-w-xl">
              These are the people who owe you for your work. You showed up. FreelancerOS has your back now.
            </p>
            {error && (
              <p className="mt-3 rounded-xl border border-amber-400/40 bg-amber-400/10 p-3 text-sm text-amber-200">{error}</p>
            )}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.08 }}
            className="overflow-auto rounded-2xl border border-white/10 max-h-[calc(100vh-270px)]"
          >
            <table className="w-full text-xs">
              <thead className="bg-white/5">
                <tr className="text-left text-slate-400">
                  <th className="p-3">#</th>
                  <th className="p-3">Client</th>
                  <th className="p-3">Work</th>
                  <th className="p-3">Email</th>
                  <th className="p-3 text-right">Invoice</th>
                  <th className="p-3">Due Date</th>
                  <th className="p-3">Added On</th>
                  <th className="p-3 text-center">Paid</th>
                  <th className="p-3"></th>
                </tr>
              </thead>

              <tbody>
                {loading &&
                  Array.from({ length: 4 }).map((_, idx) => (
                    <tr key={`skeleton-${idx}`} className="border-t border-white/5">
                      <td colSpan={9} className="p-3">
                        <div className="h-8 rounded-lg bg-white/10 animate-pulse" />
                      </td>
                    </tr>
                  ))}

                {!loading && clients.length === 0 && (
                  <tr>
                    <td colSpan={9} className="p-4 text-center text-slate-500">
                      No clients yet.
                    </td>
                  </tr>
                )}

                {clients.map((c, i) => (
                  <tr key={c.id} className="border-t border-white/5 hover:bg-white/5 transition">
                    <td className="p-3">{i + 1}</td>
                    <td className="p-3 font-medium">{c.client_name}</td>
                    <td className="p-3 text-slate-300">{c.work}</td>
                    <td className="p-3 text-slate-400">{c.client_email}</td>
                    <td className="p-3 text-right text-amber-400">INR {Number(c.amount || 0).toLocaleString()}</td>
                    <td className="p-3">{formatDate(c.due_date)}</td>
                    <td className="p-3 text-slate-400">{formatDate(c.created_at)}</td>
                    <td className="p-3 text-center">
                      {c.paid ? <span className="text-emerald-400">Yes</span> : <span className="text-amber-400">No</span>}
                    </td>
                    <td className="p-3">
                      {!c.paid && (
                        <button
                          onClick={() => markPaid(c.id)}
                          disabled={actionId === c.id}
                          className="text-xs px-4 py-2 rounded-lg bg-white/10 hover:bg-emerald-500 hover:text-black transition disabled:opacity-60"
                        >
                          {actionId === c.id ? "Saving..." : "Mark paid"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </motion.div>
        </div>
      </div>

      <div className="fixed bottom-0 left-0 w-full pb-4 pt-2 bg-gradient-to-t from-black via-black/90 to-transparent z-20">
        <div className="flex justify-center gap-6">
          <StarButton onClick={() => router.push("/dashboard")}>Home</StarButton>
          <HoverGlowButton onClick={() => router.push("/clients/new")}>+ Add client</HoverGlowButton>
        </div>
      </div>
    </div>
  );
}
