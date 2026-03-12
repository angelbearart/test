import { ENV } from "./env.ts";

export function corsHeaders(origin: string | null) {
  if (origin && ENV.ALLOWED_ORIGINS.includes(origin)) {
    return {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Headers":
        "authorization, x-client-info, apikey, content-type",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
    };
  }

  return {};
}

export function handlePreflight(req: Request) {
  const origin = req.headers.get("origin");
  const headers = corsHeaders(origin);

  if (!headers["Access-Control-Allow-Origin"]) {
    return new Response("Forbidden", { status: 403 });
  }

  return new Response(null, { headers });
}
