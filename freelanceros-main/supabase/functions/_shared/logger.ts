type LogLevel = "info" | "warn" | "error";

export function log(
  level: LogLevel,
  message: string,
  meta?: Record<string, unknown>
) {
  const entry = {
    level,
    message,
    meta,
    timestamp: new Date().toISOString(),
  };

  // Structured logging (Supabase captures stdout securely)
  Deno.stdout.writeSync(new TextEncoder().encode(JSON.stringify(entry) + "\n"));
}
