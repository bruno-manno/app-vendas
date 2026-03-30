/**
 * Minimal env-based flags. Replace with a provider (LaunchDarkly, etc.) when needed.
 */
export function readEnvFlag(name: string, defaultValue = false): boolean {
  const v = process.env[name]?.trim().toLowerCase();
  if (!v) return defaultValue;
  return v === "1" || v === "true" || v === "yes" || v === "on";
}
