/**
 * Minimal multi-provider chat completion for ops tests and future routing.
 * OpenAI / OpenRouter / Azure use the OpenAI SDK; Anthropic uses Messages API.
 */
import { createOpenAICompatibleClient } from "@/lib/openai";
import { resolveAiProvider, type AiProviderConfig } from "@/lib/ai/provider";

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

export type ChatResult = {
  provider: string;
  model: string;
  text: string;
};

export async function chatCompletion(
  messages: ChatMessage[],
  opts?: { temperature?: number; preferredProvider?: string }
): Promise<ChatResult> {
  const cfg = resolveAiProvider(opts?.preferredProvider);
  if (!cfg) {
    throw new Error("No AI provider configured. Set OPENAI_API_KEY, ANTHROPIC_API_KEY, OPENROUTER_API_KEY, or Azure OpenAI.");
  }

  if (cfg.provider === "anthropic") {
    return anthropicChat(cfg, messages, opts?.temperature ?? 0.2);
  }

  const client = createOpenAICompatibleClient();
  if (!client) throw new Error("OpenAI-compatible client unavailable");
  const res = await client.chat.completions.create({
    model: cfg.model,
    messages,
    temperature: opts?.temperature ?? 0.2,
  });
  const text = res.choices[0]?.message?.content?.trim() || "";
  return { provider: cfg.provider, model: cfg.model, text };
}

async function anthropicChat(
  cfg: AiProviderConfig,
  messages: ChatMessage[],
  temperature: number
): Promise<ChatResult> {
  const system = messages.filter((m) => m.role === "system").map((m) => m.content).join("\n");
  const converted = messages
    .filter((m) => m.role !== "system")
    .map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", content: m.content }));

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": cfg.apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: cfg.model,
      max_tokens: 1024,
      temperature,
      system: system || undefined,
      messages: converted,
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Anthropic error ${res.status}: ${body.slice(0, 200)}`);
  }

  const data = (await res.json()) as {
    content?: Array<{ type: string; text?: string }>;
  };
  const text = data.content?.filter((c) => c.type === "text").map((c) => c.text || "").join("") || "";
  return { provider: "anthropic", model: cfg.model, text };
}
