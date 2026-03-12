import { createBrowserClient } from '@supabase/ssr';

// Use the public keys from your .env.local file to initialize the client
export const supabase = createBrowserClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);