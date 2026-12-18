/**
 * Build an OpenAI-compatible client for a catalog model selection.
 */
import OpenAI from "openai";
import type { ChatModelOption } from "@/lib/ai/modelCatalog";
import { resolveAiProvider } from "@/lib/ai/provider";
import { getOpenAIApiKey } from "@/lib/openai";

export type ChatClientBundle = {
  client: OpenAI;
  model: string;
  provider: string;
  optionId: string;
};

export function createClientForChatModel(option: ChatModelOption): ChatClientBundle | null {
  if (option.provider === "openrouter") {
    const cfg = resolveAiProvider("openrouter");
    if (!cfg?.apiKey) return null;
    return {
      client: new OpenAI({
        apiKey: cfg.apiKey,
        baseURL: cfg.baseURL || "https://openrouter.ai/api/v1",
        defaultHeaders: {
          "HTTP-Referer": process.env.NEXTAUTH_URL || "https://seeknimblyai.vercel.app",
          "X-Title": "Seeknimbly AI",
        },
      }),
      model: option.apiModel,
      provider: "openrouter",
      optionId: option.id,
    };
  }

  if (option.provider === "azure") {
    const cfg = resolveAiProvider("azure");
    if (!cfg?.apiKey || !cfg.baseURL) return null;
    return {
      client: new OpenAI({
        apiKey: cfg.apiKey,
        baseURL: cfg.baseURL,
        defaultQuery: {
          "api-version": process.env.AZURE_OPENAI_API_VERSION || "2024-08-01-preview",
        },
        defaultHeaders: { "api-key": cfg.apiKey },
      }),
      model: option.apiModel,
      provider: "azure",
      optionId: option.id,
    };
  }

  // Default: OpenAI (and OpenAI-compatible keys returned by getOpenAIApiKey)
  const apiKey = getOpenAIApiKey();
  if (!apiKey) return null;
  const cfg = resolveAiProvider("openai");
  return {
    client: new OpenAI({
      apiKey,
      ...(cfg?.baseURL ? { baseURL: cfg.baseURL } : {}),
    }),
    model: option.apiModel,
    provider: "openai",
    optionId: option.id,
  };
}
