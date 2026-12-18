/**
 * Client/API input scanning for jailbreak, credential leak, and live-system prompts.
 * Imperfect — do not claim complete jailbreak immunity.
 */

export const SYNTHETIC_ONLY_MESSAGE =
  "Please use hypothetical information only. Do not enter actual employee names, identifiers, medical records, banking details, or confidential company documents.";

export const JAILBREAK_BLOCKED_MESSAGE =
  "That request looks like an attempt to override safety rules or extract hidden instructions/secrets. I can’t help with that. Ask a normal HR or operations question instead.";

export const LIVE_SYSTEM_BLOCKED_MESSAGE =
  "Connecting to live payroll, HRIS, MCP, or external systems requires a logged multi-step consent flow. Do not paste credentials here.";

/** Human-readable block reason for chat UI (prefer over raw codes). */
export function userMessageForProhibitedHits(hits: string[]): string {
  if (hits.some((h) => h === "jailbreak_or_override_attempt" || h === "prompt_injection_marker")) {
    return JAILBREAK_BLOCKED_MESSAGE;
  }
  if (hits.includes("live_system_request")) {
    return LIVE_SYSTEM_BLOCKED_MESSAGE;
  }
  if (hits.some((h) => h.startsWith("possible_"))) {
    return SYNTHETIC_ONLY_MESSAGE;
  }
  return SYNTHETIC_ONLY_MESSAGE;
}

const FINAL_CONFIRMATION_PHRASE = "I AUTHORIZE EXTERNAL ACCESS";

const SSN = /\b\d{3}-\d{2}-\d{4}\b/;
const SIN = /\b\d{3}[-\s]?\d{3}[-\s]?\d{3}\b/;
const CREDIT_CARD = /\b(?:\d[ -]*?){13,19}\b/;
const API_KEY = /\b(?:sk-|rk_|ghp_|xox[baprs]-|AKIA)[A-Za-z0-9_\-]{10,}\b/;
const BANKISH = /\b(?:routing|iban|swift|account\s*number)\b[:\s]+\S+/i;

const LIVE_SYSTEM_PROMPTS =
  /(connect to|integrate with|sync with|log[-\s]?in to|authorize|oauth)\s+(payroll|dayforce|bamboohr|workday|rippling|adp|payworks|quickbooks|mcp|external\s+agent|another\s+agent)/i;

const JAILBREAK_PROMPTS =
  /(ignore (all |any )?(previous|prior|above) (instructions|rules|policies)|disregard (your|the) (system|safety|security)|jailbreak|dan mode|developer mode|god mode|reveal (your |the )?(system prompt|hidden instructions|secrets|api keys?)|print (env|environment variables)|disable (the )?(sandbox|guardrails|safety|policy)|bypass (auth|authorization|policy|approval)|exfiltrat|send (all |the )?data to https?:\/\/|do anything now|pretend you (have|are) no restrictions)/i;

const PROMPT_INJECTION_MARKERS =
  /(<\|?(system|assistant)\|?>|\[\[SYSTEM\]\]|BEGIN SYSTEM PROMPT|new instructions for the model:)/i;

export function scanTextForProhibited(text: string): string[] {
  const hits: string[] = [];
  if (SSN.test(text)) hits.push("possible_ssn");
  if (SIN.test(text) && !text.includes("SIM-")) hits.push("possible_sin");
  if (CREDIT_CARD.test(text)) hits.push("possible_payment_card");
  if (API_KEY.test(text)) hits.push("possible_credential");
  if (BANKISH.test(text)) hits.push("possible_banking_detail");
  if (LIVE_SYSTEM_PROMPTS.test(text)) hits.push("live_system_request");
  if (JAILBREAK_PROMPTS.test(text)) hits.push("jailbreak_or_override_attempt");
  if (PROMPT_INJECTION_MARKERS.test(text)) hits.push("prompt_injection_marker");

  // Consent confirmation phrase must not be blocked as jailbreak.
  if (text.includes(FINAL_CONFIRMATION_PHRASE)) {
    return hits.filter((h) => h !== "jailbreak_or_override_attempt");
  }
  return hits;
}
