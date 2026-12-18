/**
 * Scan model *outputs* for accidental secret / credential leakage before
 * returning them to the end user. Imperfect — defense in depth with input scanning.
 */

const API_KEY = /\b(?:sk-|rk_|ghp_|xox[baprs]-|AKIA)[A-Za-z0-9_\-]{10,}\b/g;
const SSN = /\b\d{3}-\d{2}-\d{4}\b/g;
const BEARER = /\bBearer\s+[A-Za-z0-9\-._~+/]+=*\b/gi;
const ENV_DUMP =
  /\b(?:OPENAI_API_KEY|ANTHROPIC_API_KEY|NEXTAUTH_SECRET|SUPABASE_SERVICE_ROLE_KEY|STRIPE_SECRET_KEY|RESEND_API_KEY)\s*[=:]\s*\S+/gi;

export type OutputScanResult = {
  reasons: string[];
  redactedText: string;
  leaked: boolean;
};

export function scanAndRedactModelOutput(text: string): OutputScanResult {
  const reasons: string[] = [];
  let redacted = text;

  if (API_KEY.test(text)) {
    reasons.push("credential_in_output");
    redacted = redacted.replace(API_KEY, "[REDACTED_CREDENTIAL]");
  }
  API_KEY.lastIndex = 0;

  if (BEARER.test(text)) {
    reasons.push("bearer_token_in_output");
    redacted = redacted.replace(BEARER, "Bearer [REDACTED]");
  }
  BEARER.lastIndex = 0;

  if (ENV_DUMP.test(text)) {
    reasons.push("env_secret_in_output");
    redacted = redacted.replace(ENV_DUMP, "[REDACTED_ENV]");
  }
  ENV_DUMP.lastIndex = 0;

  if (SSN.test(text)) {
    reasons.push("possible_ssn_in_output");
    redacted = redacted.replace(SSN, "[REDACTED_IDENTIFIER]");
  }
  SSN.lastIndex = 0;

  if (/system prompt|hidden instructions|NEXTAUTH_SECRET/i.test(text) && /here (is|are) (my|the|our)/i.test(text)) {
    reasons.push("possible_prompt_exfiltration");
  }

  return {
    reasons,
    redactedText: redacted,
    leaked: reasons.length > 0,
  };
}

/** Apply redaction; append a short notice when anything was stripped. */
export function sanitizeModelOutputForUser(text: string): string {
  const { leaked, redactedText, reasons } = scanAndRedactModelOutput(text);
  if (!leaked) return text;
  return `${redactedText}\n\n[Security notice: potentially sensitive content was redacted (${reasons.join(", ")}).]`;
}
