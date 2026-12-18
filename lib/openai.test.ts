import { getOpenAIApiKey, getOpenAIModel } from "@/lib/openai";

describe("getOpenAIApiKey (chat dependency)", () => {
  const orig = process.env;

  afterEach(() => {
    process.env = { ...orig };
  });

  it("returns null when OPENAI_API_KEY is empty — the E2E chat failure mode", () => {
    process.env = { ...orig, OPENAI_API_KEY: "", AI_PROVIDER: "openai" };
    delete process.env.ANTHROPIC_API_KEY;
    delete process.env.OPENROUTER_API_KEY;
    delete process.env.AZURE_OPENAI_API_KEY;
    expect(getOpenAIApiKey()).toBeNull();
  });

  it("returns a sanitized key when configured", () => {
    process.env = {
      ...orig,
      OPENAI_API_KEY: "  Bearer sk-test-key-abcdefghijklmnopqrstuvwxyz  ",
      AI_PROVIDER: "openai",
    };
    expect(getOpenAIApiKey()).toBe("sk-test-key-abcdefghijklmnopqrstuvwxyz");
  });

  it("defaults chat model to gpt-4o", () => {
    process.env = { ...orig, OPENAI_API_KEY: "sk-test-aaaaaaaa" };
    delete process.env.OPENAI_MODEL;
    delete process.env.AI_MODEL;
    expect(getOpenAIModel("gpt-4o")).toBe("gpt-4o");
  });
});
