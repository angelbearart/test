"use client";

import Link from 'next/link';
import { useState, useEffect } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import { useRouter } from 'next/navigation';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [userName, setUserName] = useState("Admin");
  const router = useRouter();

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  useEffect(() => {
    const fetchUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user?.user_metadata?.full_name) {
        setUserName(user.user_metadata.full_name.split(" ")[0]);
      } else if (user?.email) {
        setUserName(user.email.split("@")[0]);
      }
    };
    fetchUser();
  }, [supabase.auth]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.refresh();
    router.push('/');
  };

  return (
    <div className="flex h-screen bg-[#04060a] text-gray-200 overflow-hidden font-sans relative">
      
      {/* SIDEBAR */}
      <aside className={`${isCollapsed ? 'w-20' : 'w-64'} transition-all duration-300 border-r border-gray-800/40 bg-[#0d1117]/50 backdrop-blur-xl flex flex-col justify-between py-6 relative z-20`}>
        <div className="space-y-8">
            
            <div className={`flex items-center ${isCollapsed ? 'justify-center' : 'px-6'} gap-3 transition-all overflow-hidden`}>
              <div className="w-5 h-5 rounded-full bg-emerald-500 shrink-0 shadow-[0_0_15px_rgba(16,185,129,0.5)]"></div>
              {!isCollapsed && <span className="text-xl font-bold text-emerald-400 whitespace-nowrap">FreelancerOS</span>}
            </div>
            
            <nav className="space-y-2 px-3">
              {!isCollapsed && <div className="text-xs font-semibold text-gray-500 mb-4 px-3">MENU</div>}
              
              <Link href="/dashboard" className={`flex items-center gap-3 px-3 py-2.5 rounded-lg bg-emerald-500/10 text-emerald-400 font-medium ${isCollapsed ? 'justify-center' : ''}`}>
                <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"></path></svg>
                {!isCollapsed && <span className="whitespace-nowrap">Dashboard</span>}
              </Link>

              <Link href="/clients" className={`flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/5 text-gray-400 transition-colors ${isCollapsed ? 'justify-center' : ''}`}>
                <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"></path></svg>
                {!isCollapsed && <span className="whitespace-nowrap">Clients</span>}
              </Link>

              <Link href="/payments" className={`flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/5 text-gray-400 transition-colors ${isCollapsed ? 'justify-center' : ''}`}>
                <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"></path></svg>
                {!isCollapsed && <span className="whitespace-nowrap">Payments</span>}
              </Link>

              <Link href="/reminders" className={`flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/5 text-gray-400 transition-colors ${isCollapsed ? 'justify-center' : ''}`}>
                <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                {!isCollapsed && <span className="whitespace-nowrap">Reminders</span>}
              </Link>
            </nav>
        </div>

        <div className="space-y-2 px-3">
          <Link href="/settings" className={`flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/5 text-gray-400 transition-colors ${isCollapsed ? 'justify-center' : ''}`}>
            <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
            {!isCollapsed && <span className="whitespace-nowrap">Settings</span>}
          </Link>

          <button onClick={handleSignOut} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-red-500/10 hover:text-red-400 text-gray-400 transition-colors ${isCollapsed ? 'justify-center' : ''}`}>
            <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path></svg>
            {!isCollapsed && <span className="whitespace-nowrap">Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* HEADER & MAIN CONTENT */}
      <div className="flex-1 flex flex-col relative z-10">
        
        <header className="h-16 flex items-center justify-between px-6 border-b border-gray-800/40 bg-[#0d1117]/30 backdrop-blur-md">
          
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="p-2 -ml-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16"></path></svg>
            </button>

            <div className="relative w-64 md:w-96 hidden sm:block">
              <svg className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
              <input 
                type="text" 
                placeholder="Search clients, payments..." 
                className="w-full bg-black/20 border border-gray-800/50 rounded-full py-1.5 pl-10 pr-4 text-sm text-gray-300 focus:outline-none focus:border-emerald-500/50 transition-all"
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 text-sm text-gray-400 bg-black/20 px-3 py-1.5 rounded-full border border-gray-800/50">
              <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]"></span>
              0 Credits
            </div>
            {/* FIXED: Now specifically routes to your /billing page! */}
            <Link href="/billing" className="hidden sm:block px-4 py-1.5 text-sm font-medium text-emerald-400 border border-emerald-500/30 rounded-full hover:bg-emerald-500/10 transition-colors">
              Buy Credits
            </Link>
            
            <div className="flex items-center gap-3 ml-2 pl-4 border-l border-gray-800/50">
              <div className="w-8 h-8 rounded-full bg-linear-to-tr from-emerald-600 to-emerald-400 flex items-center justify-center text-white font-bold shadow-[0_0_10px_rgba(16,185,129,0.3)]">
                {userName.charAt(0).toUpperCase()}
              </div>
              <div className="hidden md:block">
                <div className="text-sm font-medium text-white leading-tight">{userName}</div>
                <div className="text-[10px] text-gray-500 uppercase tracking-wider">Admin</div>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6 md:p-8 bg-transparent">
          {children}
        </main>
      </div>
      
    </div>
  );
}