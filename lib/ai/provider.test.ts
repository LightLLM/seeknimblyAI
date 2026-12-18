import { describeAiStack, resolveAiProvider } from "@/lib/ai/provider";

describe("resolveAiProvider", () => {
  const orig = process.env;

  afterEach(() => {
    process.env = orig;
  });

  it("returns null when no keys configured", () => {
    process.env = { ...orig };
    delete process.env.OPENAI_API_KEY;
    delete process.env.ANTHROPIC_API_KEY;
    delete process.env.OPENROUTER_API_KEY;
    delete process.env.AZURE_OPENAI_API_KEY;
    delete process.env.AI_PROVIDER;
    expect(resolveAiProvider()).toBeNull();
  });

  it("prefers OpenRouter when listed first and keyed", () => {
    process.env = {
      ...orig,
      AI_PROVIDER: "openrouter,openai",
      OPENROUTER_API_KEY: "or-key",
      OPENAI_API_KEY: "sk-test",
      AI_MODEL: "anthropic/claude-3.5-sonnet",
    };
    const cfg = resolveAiProvider();
    expect(cfg?.provider).toBe("openrouter");
    expect(cfg?.model).toContain("claude");
    expect(cfg?.baseURL).toContain("openrouter");
  });

  it("falls back to Anthropic", () => {
    process.env = {
      ...orig,
      AI_PROVIDER: "openai",
      AI_FALLBACK_PROVIDER: "anthropic",
    };
    delete process.env.OPENAI_API_KEY;
    process.env.ANTHROPIC_API_KEY = "ant-key";
    const cfg = resolveAiProvider();
    expect(cfg?.provider).toBe("anthropic");
  });

  it("describeAiStack redacts secrets", () => {
    process.env = { ...orig, OPENAI_API_KEY: "sk-secret", AI_PROVIDER: "openai" };
    const desc = describeAiStack();
    expect(desc.configured).toContain("openai");
    expect(JSON.stringify(desc)).not.toContain("sk-secret");
  });
});
