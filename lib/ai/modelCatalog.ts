/**
 * User-selectable chat models.
 * Open-weights models are served via OpenRouter (OpenAI-compatible).
 * Proprietary models use their native provider when configured.
 * BYOK / self-hosted unlocks catalog options with the user's own key.
 */
import type { AiProviderId } from "@/lib/ai/provider";
import { resolveAiProvider } from "@/lib/ai/provider";
import { getOpenAIApiKey } from "@/lib/openai";
import { CHAT_DEFAULT_MODEL } from "@/lib/ai/chatModel";
import type { ByokProvider, UserAiCredentials } from "@/lib/ai/userAiSettings";

export type ModelLicense = "open-weights" | "proprietary" | "custom";

export type ChatModelOption = {
  /** Stable id for the UI / request body */
  id: string;
  label: string;
  description: string;
  /** Provider that must be configured for this option */
  provider: AiProviderId | "openai_compatible";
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
  {
    id: "custom-self-hosted",
    label: "My self-hosted model",
    description: "Your Nebius / Nscale / RunPod / Lambda (or any OpenAI-compatible) endpoint",
    provider: "openai_compatible",
    apiModel: "custom",
    license: "custom",
    openSource: true,
  },
];

function platformProviderConfigured(provider: ChatModelOption["provider"]): boolean {
  if (provider === "openai_compatible") return false;
  if (provider === "openai") return !!getOpenAIApiKey() || !!resolveAiProvider("openai");
  return !!resolveAiProvider(provider as AiProviderId);
}

function byokUnlocksOption(option: ChatModelOption, creds: UserAiCredentials): boolean {
  if (creds.mode !== "byok" || !creds.apiKey || !creds.provider) return false;
  const p: ByokProvider = creds.provider;
  if (option.id === "custom-self-hosted") {
    return p === "openai_compatible" && !!creds.baseUrl && !!creds.customModel?.trim();
  }
  // Self-hosted users pick "My self-hosted model" only (deploy name lives in settings).
  if (p === "openai_compatible") return false;
  if (p === "openai") return option.provider === "openai";
  if (p === "openrouter") return option.provider === "openrouter";
  return false;
}

export type ChatModelAvailability = ChatModelOption & {
  available: boolean;
  reason?: string;
  /** How this option would be billed if selected */
  billing?: "platform" | "byok";
};

export type ListModelsContext = {
  creds?: UserAiCredentials | null;
};

/** Full catalog with availability based on platform env and optional BYOK. */
export function listChatModelsForUser(ctx?: ListModelsContext): ChatModelAvailability[] {
  const creds = ctx?.creds ?? null;
  return CHAT_MODEL_CATALOG.map((opt) => {
    const platformOk = platformProviderConfigured(opt.provider);
    const byokOk = creds ? byokUnlocksOption(opt, creds) : false;

    if (opt.id === "custom-self-hosted") {
      return {
        ...opt,
        available: byokOk,
        billing: byokOk ? "byok" : undefined,
        reason: byokOk
          ? undefined
          : "Add your self-hosted base URL, API key, and model name under Bring your own key",
      };
    }

    if (platformOk) {
      return { ...opt, available: true, billing: "platform" as const };
    }
    if (byokOk) {
      return { ...opt, available: true, billing: "byok" as const };
    }

    let reason: string;
    if (opt.provider === "openrouter") reason = "Requires OPENROUTER_API_KEY or your OpenRouter key";
    else if (opt.provider === "openai") reason = "Requires OPENAI_API_KEY or your OpenAI key";
    else if (opt.provider === "openai_compatible") reason = "Requires bring-your-own self-hosted endpoint";
    else reason = `Requires ${opt.provider} credentials`;

    return { ...opt, available: false, reason };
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
  billing: "platform" | "byok";
};

/**
 * Resolve a user-selected model id against the catalog.
 * Falls back to the first available option, then catalog default gpt-4o.
 */
export function resolveUserChatModel(
  requestedId?: string | null,
  ctx?: ListModelsContext
): ResolvedUserChatModel {
  const list = listChatModelsForUser(ctx);
  const requested = getChatModelOption(requestedId ?? undefined);
  if (requested) {
    const row = list.find((m) => m.id === requested.id);
    const byok =
      ctx?.creds?.mode === "byok" && ctx.creds.apiKey
        ? byokUnlocksOption(requested, ctx.creds)
        : false;
    return {
      option: requested,
      available: !!row?.available,
      source: "user",
      billing: byok ? "byok" : "platform",
    };
  }

  const available = list.filter((m) => m.available && m.id !== "custom-self-hosted");
  const fallback =
    available.find((m) => m.apiModel === CHAT_DEFAULT_MODEL || m.id === CHAT_DEFAULT_MODEL) ||
    available[0] ||
    CHAT_MODEL_CATALOG[0];

  const byok =
    ctx?.creds?.mode === "byok" && ctx.creds.apiKey
      ? byokUnlocksOption(fallback, ctx.creds)
      : false;

  return {
    option: fallback,
    available: platformProviderConfigured(fallback.provider) || byok,
    source: "default",
    billing: byok ? "byok" : "platform",
  };
}
