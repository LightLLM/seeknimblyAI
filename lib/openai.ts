/**
 * OpenAI-compatible client helpers.
 * Prefer lib/ai/provider.ts for multi-lab routing (OpenAI, Anthropic, Azure, OpenRouter).
 */
import OpenAI from "openai";
import { resolveAiProvider } from "@/lib/ai/provider";

/**
 * Normalize OPENAI_API_KEY for use in HTTP headers.
 * Strips whitespace, optional "Bearer " prefix, and any control characters
 * that would make the Authorization header value invalid (e.g. newlines from pasted env vars).
 */
export function getOpenAIApiKey(): string | null {
  const cfg = resolveAiProvider();
  if (cfg && (cfg.provider === "openai" || cfg.provider === "openrouter" || cfg.provider === "azure")) {
    return cfg.apiKey;
  }
  // Fall back to raw OpenAI key even if AI_PROVIDER prefers anthropic (legacy callers).
  const raw = process.env.OPENAI_API_KEY;
  if (raw == null) return null;
  const trimmed = raw.trim().replace(/^Bearer\s+/i, "").trim();
  const sanitized = trimmed.replace(/[\x00-\x1F\x7F]/g, "");
  return sanitized.length > 0 ? sanitized : null;
}

export function getOpenAIModel(defaultModel: string): string {
  const cfg = resolveAiProvider();
  if (cfg && (cfg.provider === "openai" || cfg.provider === "openrouter" || cfg.provider === "azure")) {
    return cfg.model || defaultModel;
  }
  const raw = (process.env.OPENAI_MODEL ?? process.env.AI_MODEL ?? defaultModel)
    .trim()
    .replace(/[\x00-\x1F\x7F]/g, "");
  return raw.length > 0 ? raw : defaultModel;
}

/** OpenAI SDK client pointed at OpenAI, OpenRouter, or Azure when configured. */
export function createOpenAICompatibleClient(): OpenAI | null {
  const cfg = resolveAiProvider();
  if (!cfg) {
    const key = getOpenAIApiKey();
    if (!key) return null;
    return new OpenAI({ apiKey: key });
  }

  if (cfg.provider === "anthropic") {
    // Anthropic is not OpenAI-wire compatible; callers that need Claude should use lib/ai/chat.
    const key = getOpenAIApiKey();
    if (!key) return null;
    return new OpenAI({ apiKey: key });
  }

  if (cfg.provider === "openrouter") {
    return new OpenAI({
      apiKey: cfg.apiKey,
      baseURL: cfg.baseURL,
      defaultHeaders: {
        "HTTP-Referer": process.env.NEXTAUTH_URL || "https://seeknimblyai.vercel.app",
        "X-Title": "Seeknimbly AI",
      },
    });
  }

  if (cfg.provider === "azure") {
    return new OpenAI({
      apiKey: cfg.apiKey,
      baseURL: cfg.baseURL,
      defaultQuery: { "api-version": process.env.AZURE_OPENAI_API_VERSION || "2024-08-01-preview" },
      defaultHeaders: { "api-key": cfg.apiKey },
    });
  }

  return new OpenAI({ apiKey: cfg.apiKey });
}
