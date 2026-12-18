/**
 * @jest-environment node
 */
import { NextRequest, NextResponse } from "next/server";
import { requireChatInference } from "@/lib/ai/resolveChatInference";
import { __resetUserAiSettingsMemoryForTests, upsertUserAiSettings } from "@/lib/ai/userAiSettings";

jest.mock("@/lib/requireAccess", () => ({
  requireAccessOnly: jest.fn(async () => ({ email: "byok@acme.com", credits_remaining: 3 })),
}));

jest.mock("@/lib/credits", () => ({
  consumeCreditIfNeeded: jest.fn(async () => ({ allowed: true, credits_remaining: 2, reason: "ok" })),
}));

import { consumeCreditIfNeeded } from "@/lib/credits";

describe("requireChatInference", () => {
  const orig = process.env;

  beforeEach(() => {
    process.env = {
      ...orig,
      NEXTAUTH_SECRET: "unit-test-secret-at-least-32-chars",
      OPENAI_API_KEY: "sk-platform-key-aaaaaaaa",
    };
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    delete process.env.OPENROUTER_API_KEY;
    __resetUserAiSettingsMemoryForTests();
    jest.clearAllMocks();
    (consumeCreditIfNeeded as jest.Mock).mockResolvedValue({
      allowed: true,
      credits_remaining: 2,
      reason: "ok",
    });
  });

  afterEach(() => {
    process.env = orig;
    __resetUserAiSettingsMemoryForTests();
  });

  it("burns a credit on platform mode", async () => {
    const req = new NextRequest("http://localhost:3000/api/agents/compliance/stream", { method: "POST" });
    const result = await requireChatInference(req, "gpt-4o");
    expect(result).not.toBeInstanceOf(NextResponse);
    if (result instanceof NextResponse) return;
    expect(result.bundle.billing).toBe("platform");
    expect(consumeCreditIfNeeded).toHaveBeenCalled();
  });

  it("skips credit burn when BYOK self-hosted is configured", async () => {
    await upsertUserAiSettings("byok@acme.com", {
      mode: "byok",
      byok_provider: "openai_compatible",
      api_key: "sk-user-runpod-keyxxxx",
      base_url: "https://api.runpod.ai/v1",
      custom_model: "mistral-small",
      preferred_model_id: "custom-self-hosted",
    });
    const req = new NextRequest("http://localhost:3000/api/agents/compliance/stream", { method: "POST" });
    const result = await requireChatInference(req, "custom-self-hosted");
    expect(result).not.toBeInstanceOf(NextResponse);
    if (result instanceof NextResponse) return;
    expect(result.bundle.billing).toBe("byok");
    expect(result.bundle.model).toBe("mistral-small");
    expect(result.bundle.provider).toBe("openai_compatible");
    expect(consumeCreditIfNeeded).not.toHaveBeenCalled();
  });
});
