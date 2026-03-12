import { log } from "./logger.ts";

export function handleError(err: unknown, context: string) {
  log("error", `Error in ${context}`, {
    error:
      err instanceof Error
        ? { message: err.message, stack: err.stack }
        : err,
  });

  // Generic response ONLY
  return new Response(
    JSON.stringify({ error: "Something went wrong" }),
    {
      status: 500,
      headers: { "Content-Type": "application/json" },
    }
  );
}
