/**
 * Multi-provider AI configuration.
 * Prefer not relying on a single frontier lab: configure OpenAI + Anthropic
 * and/or OpenRouter (routes across labs) + optional Azure OpenAI.
 */

export type AiProviderId = "openai" | "anthropic" | "azure" | "openrouter";

export type AiProviderConfig = {
  provider: AiProviderId;
  model: string;
  apiKey: string;
  baseURL?: string;
  /** Azure deployment name when provider === azure */
  azureDeployment?: string;
};

function sanitize(raw: string | undefined | null): string | null {
  if (raw == null) return null;
  const trimmed = raw.trim().replace(/^Bearer\s+/i, "").trim();
  const sanitized = trimmed.replace(/[\x00-\x1F\x7F]/g, "");
  return sanitized.length > 0 ? sanitized : null;
}

export function resolveAiProvider(preferred?: string): AiProviderConfig | null {
  const order = (preferred || process.env.AI_PROVIDER || "openai")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean) as AiProviderId[];

  const fallback = (process.env.AI_FALLBACK_PROVIDER || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean) as AiProviderId[];

  const tried = [...order, ...fallback.filter((p) => !order.includes(p))];

  for (const provider of tried) {
    const cfg = configFor(provider);
    if (cfg) return cfg;
  }
  return null;
}

function configFor(provider: AiProviderId): AiProviderConfig | null {
  const defaultModel =
    sanitize(process.env.AI_MODEL) ||
    sanitize(process.env.OPENAI_MODEL) ||
    defaultModelFor(provider);

  if (provider === "openai") {
    const apiKey = sanitize(process.env.OPENAI_API_KEY);
    if (!apiKey) return null;
    return { provider, model: defaultModel || "gpt-4o", apiKey };
  }

  if (provider === "openrouter") {
    const apiKey = sanitize(process.env.OPENROUTER_API_KEY);
    if (!apiKey) return null;
    return {
      provider,
      model: defaultModel || "anthropic/claude-3.5-sonnet",
      apiKey,
      baseURL: "https://openrouter.ai/api/v1",
    };
  }

  if (provider === "azure") {
    const apiKey = sanitize(process.env.AZURE_OPENAI_API_KEY);
    const endpoint = sanitize(process.env.AZURE_OPENAI_ENDPOINT);
    const deployment = sanitize(process.env.AZURE_OPENAI_DEPLOYMENT);
    if (!apiKey || !endpoint || !deployment) return null;
    return {
      provider,
      model: deployment,
      apiKey,
      baseURL: `${endpoint.replace(/\/$/, "")}/openai/deployments/${deployment}`,
      azureDeployment: deployment,
    };
  }

  if (provider === "anthropic") {
    const apiKey = sanitize(process.env.ANTHROPIC_API_KEY);
    if (!apiKey) return null;
    return {
      provider,
      model: defaultModel || "claude-3-5-sonnet-latest",
      apiKey,
      baseURL: "https://api.anthropic.com/v1",
    };
  }

  return null;
}

function defaultModelFor(provider: AiProviderId): string {
  switch (provider) {
    case "openai":
      return "gpt-4o";
    case "anthropic":
      return "claude-3-5-sonnet-latest";
    case "openrouter":
      return "anthropic/claude-3.5-sonnet";
    case "azure":
      return "gpt-4o";
    default:
      return "gpt-4o";
  }
}

/** Describe configured providers (no secrets) for ops / Mission Control. */
export function describeAiStack(): {
  active: AiProviderConfig | null;
  configured: AiProviderId[];
  models: Record<string, string>;
  policy: string;
} {
  const configured: AiProviderId[] = [];
  for (const id of ["openai", "anthropic", "azure", "openrouter"] as AiProviderId[]) {
    if (configFor(id)) configured.push(id);
  }
  const active = resolveAiProvider();
  return {
    active: active
      ? { ...active, apiKey: active.apiKey ? "[redacted]" : "" }
      : null,
    configured,
    models: {
      chat: process.env.AI_MODEL || process.env.OPENAI_MODEL || "(provider default)",
      router: process.env.AI_ROUTER_MODEL || "gpt-4o-mini / provider default",
    },
    policy:
      "Do not rely on a single frontier lab. Configure at least two of OPENAI_API_KEY, ANTHROPIC_API_KEY, OPENROUTER_API_KEY, or Azure OpenAI. AI_PROVIDER can be a comma list with AI_FALLBACK_PROVIDER.",
  };
}
