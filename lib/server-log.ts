/** Structured server logs are emitted to stdout/stderr for Vercel's runtime log stream. */
export function logServerError(event: string, error: unknown, context: Record<string, string | number | boolean> = {}) {
  const redact = (value: string) => value
    .replace(/(postgres(?:ql)?:\/\/)[^\s@]+@/gi, "$1[redacted]@")
    .replace(/(sk-or-v1-|sk-)[A-Za-z0-9_-]{12,}/g, "[redacted-key]");
  const record = {
    level: "error",
    event,
    timestamp: new Date().toISOString(),
    ...context,
    error: error instanceof Error ? { name: error.name, message: redact(error.message), stack: error.stack ? redact(error.stack) : undefined } : { message: redact(String(error)) },
  };
  console.error(JSON.stringify(record));
}
