import { createBrowserClient } from "@supabase/ssr";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

function isPlaceholder(value: string | undefined, marker: string) {
  return !value || value.includes(marker);
}

export function isSupabaseConfigured() {
  return (
    !isPlaceholder(supabaseUrl, "your-project-ref") &&
    !isPlaceholder(supabaseAnonKey, "your_prod_anon_key")
  );
}

export function getSupabaseConfigError() {
  if (!supabaseUrl) return "Missing NEXT_PUBLIC_SUPABASE_URL";
  if (!supabaseAnonKey) return "Missing NEXT_PUBLIC_SUPABASE_ANON_KEY";
  if (supabaseUrl.includes("your-project-ref")) {
    return "NEXT_PUBLIC_SUPABASE_URL is still a placeholder value";
  }
  if (supabaseAnonKey.includes("your_prod_anon_key")) {
    return "NEXT_PUBLIC_SUPABASE_ANON_KEY is still a placeholder value";
  }
  return null;
}

export function createClient() {
  if (!isSupabaseConfigured()) return null;

  return createBrowserClient(
    supabaseUrl!,
    supabaseAnonKey!
  );
}
