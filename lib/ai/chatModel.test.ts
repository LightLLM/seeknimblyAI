import { CHAT_DEFAULT_MODEL, resolveChatModel } from "@/lib/ai/chatModel";

describe("resolveChatModel (chat window)", () => {
  const orig = process.env;

  afterEach(() => {
    process.env = orig;
  });

  it("defaults to gpt-4o on the OpenAI provider", () => {
    process.env = { ...orig, OPENAI_API_KEY: "sk-test" };
    delete process.env.OPENAI_MODEL;
    delete process.env.AI_MODEL;
    delete process.env.AI_PROVIDER;
    const info = resolveChatModel();
    expect(CHAT_DEFAULT_MODEL).toBe("gpt-4o");
    expect(info.model).toBe("gpt-4o");
    expect(info.provider).toBe("openai");
    expect(info.source).toBe("default");
  });

  it("honors OPENAI_MODEL override without exposing secrets", () => {
    process.env = {
      ...orig,
      OPENAI_API_KEY: "sk-super-secret-key-do-not-leak",
      OPENAI_MODEL: "gpt-4o-mini",
      AI_PROVIDER: "openai",
    };
    const info = resolveChatModel();
    expect(info.model).toBe("gpt-4o-mini");
    expect(JSON.stringify(info)).not.toContain("sk-super-secret");
  });
});
