import {
  CHAT_MODEL_CATALOG,
  getChatModelOption,
  listChatModelsForUser,
  resolveUserChatModel,
} from "@/lib/ai/modelCatalog";

describe("CHAT_MODEL_CATALOG", () => {
  it("includes multiple open-weights options for users to pick", () => {
    const open = CHAT_MODEL_CATALOG.filter((m) => m.openSource && m.id !== "custom-self-hosted");
    expect(open.length).toBeGreaterThanOrEqual(5);
    expect(open.every((m) => m.provider === "openrouter")).toBe(true);
    expect(open.map((m) => m.id)).toEqual(
      expect.arrayContaining([
        "llama-3.3-70b",
        "mistral-small",
        "qwen-2.5-72b",
        "deepseek-v3",
        "gemma-2-27b",
      ])
    );
    expect(getChatModelOption("custom-self-hosted")?.provider).toBe("openai_compatible");
  });

  it("includes proprietary OpenAI defaults", () => {
    expect(getChatModelOption("gpt-4o")?.apiModel).toBe("gpt-4o");
    expect(getChatModelOption("gpt-4o")?.openSource).toBe(false);
  });
});

describe("listChatModelsForUser", () => {
  const orig = process.env;

  afterEach(() => {
    process.env = { ...orig };
  });

  it("marks OpenRouter open-source models unavailable without OPENROUTER_API_KEY", () => {
    process.env = { ...orig, OPENAI_API_KEY: "sk-test-aaaaaaaa" };
    delete process.env.OPENROUTER_API_KEY;
    const list = listChatModelsForUser();
    const llama = list.find((m) => m.id === "llama-3.3-70b");
    expect(llama?.available).toBe(false);
    expect(llama?.reason).toMatch(/OPENROUTER/i);
    expect(list.find((m) => m.id === "gpt-4o")?.available).toBe(true);
  });

  it("marks open-source models available when OpenRouter is configured", () => {
    process.env = {
      ...orig,
      OPENROUTER_API_KEY: "sk-or-test-aaaaaaaa",
      AI_PROVIDER: "openrouter",
    };
    delete process.env.OPENAI_API_KEY;
    const list = listChatModelsForUser();
    expect(list.find((m) => m.id === "llama-3.3-70b")?.available).toBe(true);
    expect(list.find((m) => m.id === "deepseek-v3")?.available).toBe(true);
  });
});

describe("resolveUserChatModel", () => {
  const orig = process.env;

  afterEach(() => {
    process.env = { ...orig };
  });

  it("honors a user-selected open-source model id", () => {
    process.env = { ...orig, OPENROUTER_API_KEY: "sk-or-test", AI_PROVIDER: "openrouter" };
    const resolved = resolveUserChatModel("llama-3.3-70b");
    expect(resolved.source).toBe("user");
    expect(resolved.option.apiModel).toBe("meta-llama/llama-3.3-70b-instruct");
    expect(resolved.available).toBe(true);
  });

  it("falls back to a default when selection is unknown", () => {
    process.env = { ...orig, OPENAI_API_KEY: "sk-test-bbbbbbbb" };
    delete process.env.OPENROUTER_API_KEY;
    const resolved = resolveUserChatModel("not-a-real-model");
    expect(resolved.source).toBe("default");
    expect(resolved.option.id).toBe("gpt-4o");
  });

  it("unlocks custom self-hosted when BYOK credentials are present", () => {
    process.env = { ...orig };
    delete process.env.OPENAI_API_KEY;
    delete process.env.OPENROUTER_API_KEY;
    const resolved = resolveUserChatModel("custom-self-hosted", {
      creds: {
        mode: "byok",
        provider: "openai_compatible",
        apiKey: "sk-user",
        baseUrl: "https://api.runpod.ai/v1",
        customModel: "mistral-small",
        preferredModelId: "custom-self-hosted",
      },
    });
    expect(resolved.available).toBe(true);
    expect(resolved.billing).toBe("byok");
  });
});
