/**
 * Build an OpenAI-compatible client for a catalog model selection.
 * Supports platform (env) keys and bring-your-own-key / self-hosted endpoints.
 */
import OpenAI from "openai";
import type { ChatModelOption } from "@/lib/ai/modelCatalog";
import { resolveAiProvider } from "@/lib/ai/provider";
import { getOpenAIApiKey } from "@/lib/openai";
import type { ByokProvider, UserAiCredentials } from "@/lib/ai/userAiSettings";

export type ChatClientBundle = {
  client: OpenAI;
  model: string;
  provider: string;
  optionId: string;
  /** Who pays for inference */
  billing: "platform" | "byok";
};

export type ClientCredentialsOverride = {
  apiKey: string;
  baseURL?: string | null;
  provider: ByokProvider;
  /** When set, overrides option.apiModel (self-hosted deploy name). */
  modelOverride?: string | null;
};

function openRouterHeaders(): Record<string, string> {
  return {
    "HTTP-Referer": process.env.NEXTAUTH_URL || "https://seeknimblyai.vercel.app",
    "X-Title": "Seeknimbly AI",
  };
}

function clientFromOverride(
  option: ChatModelOption,
  creds: ClientCredentialsOverride
): ChatClientBundle {
  const model = (creds.modelOverride?.trim() || option.apiModel).trim();
  if (creds.provider === "openrouter") {
    return {
      client: new OpenAI({
        apiKey: creds.apiKey,
        baseURL: creds.baseURL || "https://openrouter.ai/api/v1",
        defaultHeaders: openRouterHeaders(),
      }),
      model,
      provider: "openrouter",
      optionId: option.id,
      billing: "byok",
    };
  }

  if (creds.provider === "openai_compatible") {
    if (!creds.baseURL) {
      throw new Error("openai_compatible requires baseURL");
    }
    return {
      client: new OpenAI({
        apiKey: creds.apiKey,
        baseURL: creds.baseURL,
      }),
      model,
      provider: "openai_compatible",
      optionId: option.id,
      billing: "byok",
    };
  }

  // openai
  return {
    client: new OpenAI({
      apiKey: creds.apiKey,
      ...(creds.baseURL ? { baseURL: creds.baseURL } : {}),
    }),
    model,
    provider: "openai",
    optionId: option.id,
    billing: "byok",
  };
}

export function createClientForChatModel(
  option: ChatModelOption,
  override?: ClientCredentialsOverride | null
): ChatClientBundle | null {
  if (override?.apiKey) {
    try {
      return clientFromOverride(option, override);
    } catch {
      return null;
    }
  }

  if (option.provider === "openrouter") {
    const cfg = resolveAiProvider("openrouter");
    if (!cfg?.apiKey) return null;
    return {
      client: new OpenAI({
        apiKey: cfg.apiKey,
        baseURL: cfg.baseURL || "https://openrouter.ai/api/v1",
        defaultHeaders: openRouterHeaders(),
      }),
      model: option.apiModel,
      provider: "openrouter",
      optionId: option.id,
      billing: "platform",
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
      billing: "platform",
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
    billing: "platform",
  };
}

/**
 * Resolve a chat client using platform env keys or the user's BYOK credentials.
 */
export function createClientForUserChat(
  option: ChatModelOption,
  creds: UserAiCredentials | null | undefined
): ChatClientBundle | null {
  if (creds?.mode === "byok" && creds.apiKey && creds.provider) {
    const modelOverride =
      option.id === "custom-self-hosted" ? creds.customModel || option.apiModel : undefined;
    return createClientForChatModel(option, {
      apiKey: creds.apiKey,
      baseURL: creds.baseUrl,
      provider: creds.provider,
      modelOverride,
    });
  }
  return createClientForChatModel(option);
}
