"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase";

type Payment = {
  id: string;
  amount: number;
  credits: number;
  status: string;
  created_at: string;
};

export default function PaymentHistory() {
  const supabase = useMemo(() => createClient(), []);
  const [payments, setPayments] = useState<Payment[]>([]);

  const load = useCallback(async () => {
    if (!supabase) return;

    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return;

    const { data } = await supabase
      .from("billing_payments")
      .select("*")
      .order("created_at", { ascending: false });

    if (data) setPayments(data);
  }, [supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  return (
    <div className="mt-10">
      <h2 className="text-lg font-medium mb-4">Payment history</h2>

      {payments.length === 0 && <p className="text-sm text-slate-400">No payments yet.</p>}

      <div className="space-y-3">
        {payments.map((p) => (
          <div
            key={p.id}
            className="flex justify-between items-center rounded-xl border border-white/10 bg-white/5 p-4"
          >
            <div>
              <p className="text-sm">
                INR {p.amount} - {p.credits} credits
              </p>
              <p className="text-xs text-slate-400">{new Date(p.created_at).toLocaleString()}</p>
            </div>

            <span
              className={`text-xs px-3 py-1 rounded-full ${
                p.status === "success" ? "bg-emerald-500/20 text-emerald-400" : "bg-amber-500/20 text-amber-400"
              }`}
            >
              {p.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
