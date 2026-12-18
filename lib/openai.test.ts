import { getOpenAIApiKey, getOpenAIModel } from "@/lib/openai";

describe("openai", () => {
  const origEnv = process.env;

  beforeEach(() => {
    process.env = { ...origEnv };
  });

  afterEach(() => {
    process.env = origEnv;
  });

  describe("getOpenAIApiKey", () => {
    beforeEach(() => {
      delete process.env.AI_PROVIDER;
      delete process.env.ANTHROPIC_API_KEY;
      delete process.env.OPENROUTER_API_KEY;
      delete process.env.AZURE_OPENAI_API_KEY;
    });

    it("returns null when OPENAI_API_KEY is missing", () => {
      delete process.env.OPENAI_API_KEY;
      expect(getOpenAIApiKey()).toBe(null);
    });

    it("returns null when OPENAI_API_KEY is empty after trim", () => {
      process.env.OPENAI_API_KEY = "   ";
      expect(getOpenAIApiKey()).toBe(null);
    });

    it("returns key when set", () => {
      process.env.OPENAI_API_KEY = "sk-test123";
      expect(getOpenAIApiKey()).toBe("sk-test123");
    });

    it("strips Bearer prefix", () => {
      process.env.OPENAI_API_KEY = "Bearer sk-test456";
      expect(getOpenAIApiKey()).toBe("sk-test456");
    });

    it("strips control characters and newlines", () => {
      process.env.OPENAI_API_KEY = "sk-test\n\r\x00abc";
      expect(getOpenAIApiKey()).toBe("sk-testabc");
    });
  });

  describe("getOpenAIModel", () => {
    beforeEach(() => {
      delete process.env.AI_PROVIDER;
      delete process.env.AI_MODEL;
      delete process.env.ANTHROPIC_API_KEY;
      delete process.env.OPENROUTER_API_KEY;
    });

    it("returns default when OPENAI_MODEL is missing", () => {
      delete process.env.OPENAI_MODEL;
      delete process.env.OPENAI_API_KEY;
      expect(getOpenAIModel("gpt-4o")).toBe("gpt-4o");
    });

    it("returns env value when set", () => {
      process.env.OPENAI_API_KEY = "sk-test";
      process.env.OPENAI_MODEL = "gpt-4o-mini";
      expect(getOpenAIModel("gpt-4o")).toBe("gpt-4o-mini");
    });

    it("returns default when OPENAI_MODEL is empty after sanitize", () => {
      delete process.env.OPENAI_API_KEY;
      process.env.OPENAI_MODEL = "  \n  ";
      expect(getOpenAIModel("gpt-4o")).toBe("gpt-4o");
    });
  });
});
