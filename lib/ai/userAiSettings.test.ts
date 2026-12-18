/**
 * @jest-environment node
 */
import {
  __resetUserAiSettingsMemoryForTests,
  clearUserAiSettings,
  getUserAiCredentials,
  getUserAiSettingsPublic,
  upsertUserAiSettings,
} from "@/lib/ai/userAiSettings";

describe("userAiSettings BYOK", () => {
  const orig = process.env;

  beforeEach(() => {
    process.env = {
      ...orig,
      NEXTAUTH_SECRET: "unit-test-secret-at-least-32-chars",
    };
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    delete process.env.BYOK_ENCRYPTION_KEY;
    __resetUserAiSettingsMemoryForTests();
  });

  afterEach(() => {
    process.env = orig;
    __resetUserAiSettingsMemoryForTests();
  });

  it("defaults to platform mode with no key", async () => {
    const pub = await getUserAiSettingsPublic("user@acme.com");
    expect(pub.mode).toBe("platform");
    expect(pub.has_api_key).toBe(false);
  });

  it("stores encrypted self-hosted credentials and never exposes raw key publicly", async () => {
    const pub = await upsertUserAiSettings("user@acme.com", {
      mode: "byok",
      byok_provider: "openai_compatible",
      api_key: "sk-runpod-secret-abcdef",
      base_url: "https://api.runpod.ai/v1",
      custom_model: "qwen2.5-72b",
      preferred_model_id: "custom-self-hosted",
    });
    expect(pub.mode).toBe("byok");
    expect(pub.has_api_key).toBe(true);
    expect(pub.key_hint).toBe("••••cdef");
    expect(pub.base_url).toBe("https://api.runpod.ai/v1");
    expect(JSON.stringify(pub)).not.toMatch(/sk-runpod-secret/);

    const creds = await getUserAiCredentials("user@acme.com");
    expect(creds.apiKey).toBe("sk-runpod-secret-abcdef");
    expect(creds.customModel).toBe("qwen2.5-72b");
  });

  it("requires base URL for openai_compatible", async () => {
    await expect(
      upsertUserAiSettings("user@acme.com", {
        mode: "byok",
        byok_provider: "openai_compatible",
        api_key: "sk-enough-length",
      })
    ).rejects.toThrow(/base URL/i);
  });

  it("clears back to platform", async () => {
    await upsertUserAiSettings("user@acme.com", {
      mode: "byok",
      byok_provider: "openai",
      api_key: "sk-openai-test-keyxx",
    });
    const cleared = await clearUserAiSettings("user@acme.com");
    expect(cleared.mode).toBe("platform");
    expect(cleared.has_api_key).toBe(false);
    const creds = await getUserAiCredentials("user@acme.com");
    expect(creds.apiKey).toBeNull();
  });
});
