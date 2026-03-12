export const ENV = {
  SUPABASE_URL: Deno.env.get("SUPABASE_URL")!,
  SERVICE_ROLE_KEY: Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  ALLOWED_ORIGINS: (Deno.env.get("ALLOWED_ORIGINS") ??
    "http://localhost:3000,http://localhost:3001,http://127.0.0.1:3000,http://127.0.0.1:3001")
    .split(","),

  NODE_ENV: Deno.env.get("NODE_ENV") ?? "development",
};
