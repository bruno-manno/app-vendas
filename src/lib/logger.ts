/**
 * Minimal structured logging for server-side operations (POC).
 * Logs JSON lines to stdout for grep-friendly inspection.
 */
export function logEvent(
  event: string,
  payload: Record<string, unknown> = {},
): void {
  const line = JSON.stringify({
    ts: new Date().toISOString(),
    event,
    ...payload,
  });
  console.log(line);
}
