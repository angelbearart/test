"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient, getSupabaseConfigError } from "@/lib/supabase";
import { motion } from "framer-motion";
import PremiumBackdrop from "@/components/ui/premium-backdrop";

export default function AuthPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [mode, setMode] = useState<"signup" | "login">("signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [urlError] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    const params = new URLSearchParams(window.location.search);
    return params.get("error");
  });

  const configError = getSupabaseConfigError();

  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getSession().then(({ error: sessionError }) => {
      if (sessionError?.message?.includes("Invalid Refresh Token")) {
        supabase.auth.signOut();
      }
    });
  }, [supabase]);

  useEffect(() => {
    router.prefetch("/dashboard");
  }, [router]);

  async function handleSignup() {
    if (!supabase) {
      setError(configError ?? "Supabase is not configured.");
      return;
    }

    if (!email || !password || !name) {
      setError("Name, email and password are required.");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");

    const { data, error: signupError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { name },
        emailRedirectTo: `${window.location.origin}/auth/confirm`,
      },
    });

    if (signupError) {
      setError(signupError.message);
      setLoading(false);
      return;
    }

    if (!data.user) {
      setError("Signup failed. Please try again.");
      setLoading(false);
      return;
    }

    setMessage("Check your email to confirm your account. If you do not receive it, check spam/promotions and verify Supabase Auth email settings.");
    setLoading(false);
  }

  async function handleLoginWithPassword() {
    if (!supabase) {
      setError(configError ?? "Supabase is not configured.");
      return;
    }

    if (!email || !password) {
      setError("Email and password are required.");
      return;
    }

    setLoading(true);
    setError("");

    const { error: loginError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (loginError) {
      setError(loginError.message);
      setLoading(false);
      return;
    }

    router.push("/dashboard");
  }

  async function handleLoginWithEmail() {
    if (!supabase) {
      setError(configError ?? "Supabase is not configured.");
      return;
    }

    if (!email) {
      setError("Email is required.");
      return;
    }

    setLoading(true);
    setError("");

    const { error: otpError } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (otpError) {
      setError(otpError.message);
      setLoading(false);
      return;
    }

    setMessage("Check your email to confirm sign in.");
    setLoading(false);
  }

  async function handleGoogleAuth() {
    if (!supabase) {
      setError(configError ?? "Supabase is not configured.");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");

    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (oauthError) {
      setError(oauthError.message);
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen bg-black flex items-center justify-center text-white px-6 overflow-hidden">
      <PremiumBackdrop />
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: "easeOut" }}
        className="w-full max-w-md space-y-6 rounded-3xl border border-white/15 bg-black/45 p-7 shadow-[0_20px_60px_rgba(0,0,0,0.55)] backdrop-blur-md"
      >
        <h1 className="text-3xl font-light text-center">
          {mode === "signup" ? "Welcome." : "Welcome back."}
        </h1>

        {configError && (
          <p className="rounded-xl border border-amber-400/40 bg-amber-400/10 p-3 text-sm text-amber-200">
            Auth is unavailable: {configError}
          </p>
        )}

        {urlError === "supabase_not_configured" && (
          <p className="rounded-xl border border-amber-400/40 bg-amber-400/10 p-3 text-sm text-amber-200">
            Supabase is not configured. Update `.env.local` to enable authentication.
          </p>
        )}

        {mode === "signup" && (
          <input
            placeholder="Your name"
            className="w-full p-4 bg-white/5 rounded-xl border border-transparent focus:border-emerald-400/60 focus:outline-none transition"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        )}

        <input
          placeholder="Email"
          className="w-full p-4 bg-white/5 rounded-xl border border-transparent focus:border-emerald-400/60 focus:outline-none transition"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <input
          type="password"
          placeholder="Password"
          className="w-full p-4 bg-white/5 rounded-xl border border-transparent focus:border-emerald-400/60 focus:outline-none transition"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        {error && <p className="text-red-400 text-sm">{error}</p>}
        {message && <p className="text-emerald-400 text-sm">{message}</p>}

        <motion.button
          onClick={handleGoogleAuth}
          disabled={loading || !!configError}
          className="w-full bg-white text-black py-4 rounded-xl disabled:opacity-60 disabled:cursor-not-allowed hover:bg-emerald-400 transition-transform hover:scale-[1.01] active:scale-[0.99] flex items-center justify-center gap-3 font-medium"
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.99 }}
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
            <path
              fill="#EA4335"
              d="M12 10.2v3.9h5.4c-.2 1.2-1.4 3.6-5.4 3.6-3.2 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.8 0 3 .8 3.7 1.5l2.5-2.4C16.7 3.4 14.6 2.5 12 2.5 6.8 2.5 2.6 6.8 2.6 12s4.2 9.5 9.4 9.5c5.4 0 9-3.8 9-9.1 0-.6-.1-1-.2-1.4H12z"
            />
          </svg>
          Continue with Google
        </motion.button>

        <button
          onClick={mode === "signup" ? handleSignup : handleLoginWithPassword}
          disabled={loading || !!configError}
          className="w-full bg-white text-black py-4 rounded-xl disabled:opacity-60 disabled:cursor-not-allowed hover:bg-emerald-500 transition-transform hover:scale-[1.01] active:scale-[0.99]"
        >
          {loading ? "Please wait..." : mode === "signup" ? "Create account" : "Login with password"}
        </button>

        {mode === "login" && (
          <button
            onClick={handleLoginWithEmail}
            disabled={loading || !!configError}
            className="w-full bg-white/10 text-white py-4 rounded-xl disabled:opacity-60 disabled:cursor-not-allowed hover:bg-white/20 transition-transform hover:scale-[1.01] active:scale-[0.99]"
          >
            Send login email
          </button>
        )}

        <button
          onClick={() => setMode(mode === "signup" ? "login" : "signup")}
          disabled={loading}
          className="text-sm text-slate-400 w-full disabled:opacity-60"
        >
          {mode === "signup" ? "Already have an account? Login" : "New here? Create account"}
        </button>
      </motion.div>
    </div>
  );
}
