/**
 * User-selectable chat models.
 * Open-weights models are served via OpenRouter (OpenAI-compatible).
 * Proprietary models use their native provider when configured.
 */
import type { AiProviderId } from "@/lib/ai/provider";
import { resolveAiProvider } from "@/lib/ai/provider";
import { getOpenAIApiKey } from "@/lib/openai";
import { CHAT_DEFAULT_MODEL } from "@/lib/ai/chatModel";

export type ModelLicense = "open-weights" | "proprietary";

export type ChatModelOption = {
  /** Stable id for the UI / request body */
  id: string;
  label: string;
  description: string;
  /** Provider that must be configured for this option */
  provider: AiProviderId;
  /** Model string sent to the API */
  apiModel: string;
  license: ModelLicense;
  /** True for open-weights / community models */
  openSource: boolean;
};

/** Curated catalog — prefer OpenRouter for open-weights diversity. */
export const CHAT_MODEL_CATALOG: ChatModelOption[] = [
  {
    id: "gpt-4o",
    label: "GPT-4o",
    description: "OpenAI flagship — strong general HR reasoning",
    provider: "openai",
    apiModel: "gpt-4o",
    license: "proprietary",
    openSource: false,
  },
  {
    id: "gpt-4o-mini",
    label: "GPT-4o mini",
    description: "OpenAI — faster / lower cost",
    provider: "openai",
    apiModel: "gpt-4o-mini",
    license: "proprietary",
    openSource: false,
  },
  {
    id: "claude-sonnet",
    label: "Claude Sonnet",
    description: "Anthropic via OpenRouter — careful long-form drafting",
    provider: "openrouter",
    apiModel: "anthropic/claude-3.5-sonnet",
    license: "proprietary",
    openSource: false,
  },
  {
    id: "llama-3.3-70b",
    label: "Llama 3.3 70B",
    description: "Meta open-weights — strong general assistant",
    provider: "openrouter",
    apiModel: "meta-llama/llama-3.3-70b-instruct",
    license: "open-weights",
    openSource: true,
  },
  {
    id: "llama-3.1-8b",
    label: "Llama 3.1 8B",
    description: "Meta open-weights — fast & economical",
    provider: "openrouter",
    apiModel: "meta-llama/llama-3.1-8b-instruct",
    license: "open-weights",
    openSource: true,
  },
  {
    id: "mistral-small",
    label: "Mistral Small",
    description: "Mistral open-weights — efficient European lab model",
    provider: "openrouter",
    apiModel: "mistralai/mistral-small-3.1-24b-instruct",
    license: "open-weights",
    openSource: true,
  },
  {
    id: "qwen-2.5-72b",
    label: "Qwen 2.5 72B",
    description: "Alibaba open-weights — strong multilingual / structured work",
    provider: "openrouter",
    apiModel: "qwen/qwen-2.5-72b-instruct",
    license: "open-weights",
    openSource: true,
  },
  {
    id: "deepseek-v3",
    label: "DeepSeek V3",
    description: "DeepSeek open-weights — strong reasoning / coding",
    provider: "openrouter",
    apiModel: "deepseek/deepseek-chat",
    license: "open-weights",
    openSource: true,
  },
  {
    id: "gemma-2-27b",
    label: "Gemma 2 27B",
    description: "Google open-weights — compact instruction model",
    provider: "openrouter",
    apiModel: "google/gemma-2-27b-it",
    license: "open-weights",
    openSource: true,
  },
  {
    id: "phi-4",
    label: "Phi-4",
    description: "Microsoft open-weights — small but capable",
    provider: "openrouter",
    apiModel: "microsoft/phi-4",
    license: "open-weights",
    openSource: true,
  },
];

function providerConfigured(provider: AiProviderId): boolean {
  if (provider === "openai") return !!getOpenAIApiKey() || !!resolveAiProvider("openai");
  return !!resolveAiProvider(provider);
}

export type ChatModelAvailability = ChatModelOption & {
  available: boolean;
  reason?: string;
};

/** Full catalog with availability based on configured API keys (no secrets). */
export function listChatModelsForUser(): ChatModelAvailability[] {
  return CHAT_MODEL_CATALOG.map((opt) => {
    const available = providerConfigured(opt.provider);
    return {
      ...opt,
      available,
      reason: available
        ? undefined
        : opt.provider === "openrouter"
          ? "Requires OPENROUTER_API_KEY"
          : opt.provider === "openai"
            ? "Requires OPENAI_API_KEY"
            : `Requires ${opt.provider} credentials`,
    };
  });
}

export function getChatModelOption(id: string | null | undefined): ChatModelOption | undefined {
  if (!id) return undefined;
  return CHAT_MODEL_CATALOG.find((m) => m.id === id || m.apiModel === id);
}

export type ResolvedUserChatModel = {
  option: ChatModelOption;
  available: boolean;
  source: "user" | "default";
};

/**
 * Resolve a user-selected model id against the catalog.
 * Falls back to the first available option, then catalog default gpt-4o.
 */
export function resolveUserChatModel(requestedId?: string | null): ResolvedUserChatModel {
  const requested = getChatModelOption(requestedId ?? undefined);
  if (requested) {
    return {
      option: requested,
      available: providerConfigured(requested.provider),
      source: "user",
    };
  }

  const available = listChatModelsForUser().filter((m) => m.available);
  const fallback =
    available.find((m) => m.apiModel === CHAT_DEFAULT_MODEL || m.id === CHAT_DEFAULT_MODEL) ||
    available[0] ||
    CHAT_MODEL_CATALOG[0];

  return {
    option: fallback,
    available: providerConfigured(fallback.provider),
    source: "default",
  };
}
