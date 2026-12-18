/**
 * Local / agent-dev mode helpers.
 * `next start` sets NODE_ENV=production even on localhost, so rely on
 * ALLOW_LOCAL_TRIAL=1 (already used by corporate trial signup) rather than
 * NODE_ENV alone.
 */

export function isLocalEmailMode(): boolean {
  if (process.env.ALLOW_LOCAL_TRIAL === "1") return true;
  return process.env.NODE_ENV !== "production" && !process.env.RESEND_API_KEY;
}

export function isAiConfigured(): boolean {
  const keys = [
    process.env.OPENAI_API_KEY,
    process.env.ANTHROPIC_API_KEY,
    process.env.OPENROUTER_API_KEY,
    process.env.AZURE_OPENAI_API_KEY,
  ];
  return keys.some((k) => typeof k === "string" && k.trim().length > 0);
}
