import { isAiConfigured, isLocalEmailMode } from "@/lib/localMode";

describe("isLocalEmailMode", () => {
  const orig = process.env;

  afterEach(() => {
    process.env = { ...orig };
  });

  it("is true when ALLOW_LOCAL_TRIAL=1 even under NODE_ENV=production", () => {
    process.env = {
      ...orig,
      ALLOW_LOCAL_TRIAL: "1",
      NODE_ENV: "production",
    };
    delete process.env.RESEND_API_KEY;
    expect(isLocalEmailMode()).toBe(true);
  });

  it("is false in production without ALLOW_LOCAL_TRIAL or Resend", () => {
    process.env = { ...orig, NODE_ENV: "production" };
    delete process.env.ALLOW_LOCAL_TRIAL;
    delete process.env.RESEND_API_KEY;
    expect(isLocalEmailMode()).toBe(false);
  });
});

describe("isAiConfigured", () => {
  const orig = process.env;

  afterEach(() => {
    process.env = { ...orig };
  });

  it("is false when OPENAI_API_KEY is empty", () => {
    process.env = { ...orig, OPENAI_API_KEY: "" };
    delete process.env.ANTHROPIC_API_KEY;
    delete process.env.OPENROUTER_API_KEY;
    delete process.env.AZURE_OPENAI_API_KEY;
    expect(isAiConfigured()).toBe(false);
  });

  it("is true when OPENAI_API_KEY is set", () => {
    process.env = { ...orig, OPENAI_API_KEY: "sk-test-aaaaaaaaaaaaaaaa" };
    expect(isAiConfigured()).toBe(true);
  });
});
