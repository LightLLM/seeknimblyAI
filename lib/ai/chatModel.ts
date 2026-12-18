/**
 * Chat-window model resolution.
 * Default production chat/agent path uses OpenAI-compatible gpt-4o unless overridden.
 */
import { getOpenAIModel } from "@/lib/openai";
import { resolveAiProvider } from "@/lib/ai/provider";

/** Default model for the in-app chat window (agent + HR streams). */
export const CHAT_DEFAULT_MODEL = "gpt-4o";

export type ChatModelInfo = {
  model: string;
  provider: string;
  source: "env" | "default";
};

/**
 * Resolves which model the chat window will call.
 * Never returns API keys.
 */
export function resolveChatModel(): ChatModelInfo {
  const cfg = resolveAiProvider();
  const model = getOpenAIModel(CHAT_DEFAULT_MODEL);
  const fromEnv = !!(process.env.AI_MODEL || process.env.OPENAI_MODEL);
  return {
    model,
    provider: cfg?.provider || "openai",
    source: fromEnv ? "env" : "default",
  };
}
