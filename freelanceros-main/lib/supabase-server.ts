import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

function isPlaceholder(value: string | undefined, marker: string) {
  return !value || value.includes(marker);
}

export function isServerSupabaseConfigured() {
  return (
    !isPlaceholder(supabaseUrl, "your-project-ref") &&
    !isPlaceholder(supabaseAnonKey, "your_prod_anon_key")
  );
}

function requireSupabaseServerConfig() {
  if (!isServerSupabaseConfigured()) {
    throw new Error("SUPABASE_NOT_CONFIGURED");
  }
}

// Server components: read cookies only. Avoid mutating cookies here.
export async function createServerSupabase() {
  requireSupabaseServerConfig();
  const cookieStore = await cookies();

  return createServerClient(supabaseUrl!, supabaseAnonKey!, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll() {
        // No-op in server components to avoid runtime errors.
      },
    },
  });
}

// Route handlers: allow cookie mutations for auth flows.
export async function createRouteHandlerSupabase() {
  requireSupabaseServerConfig();
  const cookieStore = await cookies();

  return createServerClient(supabaseUrl!, supabaseAnonKey!, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          cookieStore.set(name, value, options);
        });
      },
    },
  });
}
