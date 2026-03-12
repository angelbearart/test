"use client";
import { GlowingCard } from "@/components/ui/glowing-card";
import { ShaderBackground } from "@/components/ui/background-paper-shaders";
import { useEffect, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { useRouter } from "next/navigation"; // 1. Imported the router!

export default function DashboardPage() {
  const router = useRouter(); // 2. Initialized the router!
  
  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const [userName, setUserName] = useState("there");
  const [stats, setStats] = useState({
    pendingCount: 0,
    receivedCount: 0,
    pendingAmount: 0,
    activeClients: 0,
  });
  const [recentActivity, setRecentActivity] = useState<any[]>([]);
  const [topClients, setTopClients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboardData() {
      const { data: { user } } = await supabase.auth.getUser();
      if (user?.user_metadata?.full_name) {
        setUserName(user.user_metadata.full_name.split(" ")[0]);
      } else if (user?.email) {
        setUserName(user.email.split("@")[0]);
      }

      try {
        const { data: clients } = await supabase.from("clients").select("*");
        const { data: payments } = await supabase.from("payments").select("*");

        const activeClientsCount = clients?.length || 0;
        const pending = payments?.filter(p => p.status === "pending") || [];
        const received = payments?.filter(p => p.status === "paid") || [];
        
        const totalPendingAmount = pending.reduce((sum, p) => sum + (p.amount || 0), 0);

        setStats({
          pendingCount: pending.length,
          receivedCount: received.length,
          pendingAmount: totalPendingAmount,
          activeClients: activeClientsCount,
        });

        setRecentActivity(payments?.slice(0, 4) || []);
        setTopClients(clients?.slice(0, 4) || []);

      } catch (error) {
        console.error("Error fetching data:", error);
      } finally {
        setLoading(false);
      }
    }

    loadDashboardData();
  }, [supabase]);

  if (loading) {
    return <div className="text-white p-8 animate-pulse">Loading your dashboard...</div>;
  }

  return (
    <>
      <ShaderBackground />

      <div className="max-w-7xl mx-auto space-y-6 pb-12 relative z-10">
        
        <div className="flex justify-between items-end mb-10">
          <div>
            <h1 className="text-4xl font-light text-white mb-3 tracking-tight">
              Hey {userName},
            </h1>
            <p className="text-slate-400 text-[15px] max-w-2xl leading-relaxed">
              These are the people who owe you for your work. You showed up. FreelancerOS <br className="hidden sm:block" />
              has your back now.
            </p>
          </div>
          
          <div className="flex gap-3">
            {/* 3. Added onClick routers to the buttons! */}
            <button 
              onClick={() => router.push('/clients')}
              className="px-5 py-2.5 bg-emerald-400 text-slate-950 font-semibold rounded-lg hover:bg-emerald-300 transition-colors flex items-center gap-2 text-sm shadow-[0_0_15px_rgba(16,185,129,0.2)]"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path></svg>
              Add Client
            </button>
            <button 
              onClick={() => router.push('/reminders')}
              className="px-5 py-2.5 bg-white/5 border border-white/10 text-white font-medium rounded-lg hover:bg-white/10 transition-colors flex items-center gap-2 text-sm backdrop-blur-sm"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"></path></svg>
              Send Reminder
            </button>
          </div>
        </div>

        {/* ... Rest of your GlowingCards code stays exactly the same down here! */}

        {/* Top Stat Cards Wrapped in Glowing Effect */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {/* Payments Pending */}
          <GlowingCard className="h-36">
            <div className="flex justify-between items-start">
              <h3 className="text-[11px] font-bold text-gray-500 tracking-wider">PAYMENTS PENDING</h3>
              <div className="p-1.5 bg-yellow-500/10 rounded-lg"><svg className="w-4 h-4 text-yellow-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg></div>
            </div>
            <div>
              <div className="text-3xl font-bold text-yellow-500 mb-1">{stats.pendingCount}</div>
              <div className="text-xs text-gray-500">{stats.pendingCount === 0 ? 'All caught up!' : 'Awaiting payment'}</div>
            </div>
          </GlowingCard>

          {/* Payments Received */}
          <GlowingCard className="h-36">
            <div className="flex justify-between items-start">
              <h3 className="text-[11px] font-bold text-gray-500 tracking-wider">PAYMENTS RECEIVED</h3>
              <div className="p-1.5 bg-emerald-500/10 rounded-lg"><svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"></path></svg></div>
            </div>
            <div>
              <div className="text-3xl font-bold text-emerald-400 mb-1">{stats.receivedCount}</div>
              <div className="text-xs text-gray-500">Successfully processed</div>
            </div>
          </GlowingCard>

          {/* Pending Amount */}
          <GlowingCard className="h-36">
            <div className="flex justify-between items-start">
              <h3 className="text-[11px] font-bold text-gray-500 tracking-wider">PENDING AMOUNT</h3>
              <div className="p-1.5 bg-gray-800 rounded-lg"><svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"></path></svg></div>
            </div>
            <div>
              <div className="text-3xl font-bold text-white mb-1">₹{stats.pendingAmount.toLocaleString()}</div>
              <div className="text-xs text-gray-500">Total outstanding</div>
            </div>
          </GlowingCard>

          {/* Active Clients */}
          <GlowingCard className="h-36">
            <div className="flex justify-between items-start">
              <h3 className="text-[11px] font-bold text-gray-500 tracking-wider">ACTIVE CLIENTS</h3>
              <div className="p-1.5 bg-gray-800 rounded-lg"><svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"></path></svg></div>
            </div>
            <div>
              <div className="text-3xl font-bold text-white mb-1">{stats.activeClients}</div>
              <div className="text-xs text-gray-500">In your database</div>
            </div>
          </GlowingCard>
        </div>

        {/* Middle Row Layout Boxes Wrapped in Glowing Effect */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Recent Activity */}
          <GlowingCard className="lg:col-span-2">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-emerald-500/10 rounded-lg"><svg className="w-5 h-5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"></path></svg></div>
              <div>
                <h3 className="text-sm font-semibold text-white">Recent Activity</h3>
                <p className="text-xs text-gray-500">Latest payment events</p>
              </div>
            </div>

            <div className="space-y-6 mt-2">
              {recentActivity.length === 0 ? (
                <p className="text-sm text-gray-500">No activity yet. Add a client to get started!</p>
              ) : (
                recentActivity.map((activity, index) => (
                  <div key={index} className="flex justify-between items-center">
                    <div className="flex items-center gap-4">
                      <div className="w-8 h-8 rounded-full bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20">
                        <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-white">{activity.client_name || "Unknown Client"}</p>
                        <p className="text-xs text-gray-500">Status: {activity.status}</p>
                      </div>
                    </div>
                    <span className="text-sm font-bold text-emerald-400">₹{activity.amount?.toLocaleString() || 0}</span>
                  </div>
                ))
              )}
            </div>
          </GlowingCard>

          {/* Top Clients */}
          <GlowingCard>
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-emerald-500/10 rounded-lg"><svg className="w-5 h-5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"></path></svg></div>
              <div>
                <h3 className="text-sm font-semibold text-white">Your Clients</h3>
                <p className="text-xs text-gray-500">Recently added</p>
              </div>
            </div>

            <div className="space-y-5">
              {topClients.length === 0 ? (
                <p className="text-sm text-gray-500">You haven't added any clients yet.</p>
              ) : (
                topClients.map((client, index) => (
                  <div key={index}>
                    <div className="flex justify-between items-center text-sm mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="w-4 h-4 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-[10px] font-bold">{index + 1}</span>
                        <span className="font-medium text-white">{client.name || client.company_name || "Unnamed Client"}</span>
                      </div>
                    </div>
                    <div className="h-1.5 w-full bg-gray-800 rounded-full overflow-hidden"><div className="h-full bg-emerald-400 w-full"></div></div>
                  </div>
                ))
              )}
            </div>
          </GlowingCard>
        </div>
      </div>
    </>
  );
}