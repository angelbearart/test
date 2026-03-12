"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient, getSupabaseConfigError } from "@/lib/supabase";
import { Bell } from "lucide-react";
import { formatNotification } from "./formatNotification";
import { AnimatePresence, motion } from "framer-motion";

type EmailNotificationRow = {
  id: string;
  client_id: string;
  tone: "polite" | "firm" | "final";
  sent_at: string;
  attempt_number: number;
};

type ClientMeta = {
  id: string;
  client_name: string;
  work: string;
};

export default function NotificationBell() {
  const supabase = useMemo(() => createClient(), []);
  const configError = getSupabaseConfigError();
  const [notifications, setNotifications] = useState<EmailNotificationRow[]>([]);
  const [clientMap, setClientMap] = useState<Record<string, ClientMeta>>({});
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadNotifications = useCallback(async () => {
    if (!supabase) return;

    const { data: auth, error: authError } = await supabase.auth.getUser();
    if (authError?.message?.includes("Invalid Refresh Token")) {
      await supabase.auth.signOut();
      return;
    }
    if (!auth.user) return;

    const { data, error } = await supabase
      .from("email_logs")
      .select(
        `
        id,
        client_id,
        tone,
        sent_at,
        attempt_number
      `
      )
      .order("sent_at", { ascending: false })
      .limit(10);

    if (error) {
      setLoading(false);
      return;
    }

    setNotifications(data ?? []);

    const uniqueClientIds = Array.from(new Set((data ?? []).map((n) => n.client_id)));
    if (uniqueClientIds.length === 0) {
      setClientMap({});
      setLoading(false);
      return;
    }

    const { data: clients } = await supabase
      .from("clients")
      .select("id,client_name,work")
      .in("id", uniqueClientIds);

    const nextMap: Record<string, ClientMeta> = {};
    for (const c of clients ?? []) {
      nextMap[c.id] = c;
    }
    setClientMap(nextMap);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadNotifications();
    const t = setInterval(loadNotifications, 30000);
    return () => clearInterval(t);
  }, [loadNotifications]);

  return (
    <div className="relative">
      <motion.button
        onClick={() => setOpen(!open)}
        className="relative p-2 rounded-full bg-white/10 hover:bg-white/20 transition"
        title={configError ? "Notifications unavailable until Supabase is configured" : "Notifications"}
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.95 }}
      >
        <Bell size={18} />
        {notifications.length > 0 && (
          <motion.span
            initial={{ scale: 0.8 }}
            animate={{ scale: [1, 1.08, 1] }}
            transition={{ duration: 1.2, repeat: Infinity }}
            className="absolute -right-1 -top-1 min-w-5 h-5 rounded-full bg-emerald-500 px-1 text-[10px] font-semibold text-black flex items-center justify-center"
          >
            {notifications.length > 99 ? "99+" : notifications.length}
          </motion.span>
        )}
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="absolute right-0 mt-3 w-96 bg-black/95 backdrop-blur-md border border-white/10 rounded-xl shadow-xl z-50"
          >
            <div className="p-3 border-b border-white/10 text-sm font-medium">Notifications</div>

            <div className="max-h-80 overflow-y-auto">
              {!supabase && (
                <p className="p-4 text-sm text-amber-300">Supabase is not configured.</p>
              )}

              {supabase && loading && <p className="p-4 text-sm text-slate-400">Loading notifications...</p>}

              {supabase && !loading && notifications.length === 0 && <p className="p-4 text-sm text-slate-400">No notifications yet.</p>}

              {notifications.map((n) => {
                const client = clientMap[n.client_id];
                if (!client) return null;

                return (
                  <motion.div
                    key={n.id}
                    initial={{ opacity: 0, x: 6 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="p-4 text-sm border-b border-white/5 hover:bg-white/5"
                  >
                    {formatNotification(n.tone, client.client_name, client.work)}
                    <div className="text-xs text-slate-500 mt-1">{new Date(n.sent_at).toLocaleString()}</div>
                    <div className="text-xs text-slate-500">Attempt #{n.attempt_number}</div>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
