/**
 * @jest-environment node
 */
import { NextRequest } from "next/server";
import { GET, PUT, DELETE } from "@/app/api/ai/settings/route";
import { __resetUserAiSettingsMemoryForTests } from "@/lib/ai/userAiSettings";

jest.mock("@/lib/requireAccess", () => ({
  requireAccessOnly: jest.fn(async () => ({ email: "settings@acme.com", credits_remaining: 10 })),
}));

describe("/api/ai/settings", () => {
  const orig = process.env;

  beforeEach(() => {
    process.env = { ...orig, NEXTAUTH_SECRET: "unit-test-secret-at-least-32-chars" };
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    __resetUserAiSettingsMemoryForTests();
  });

  afterEach(() => {
    process.env = orig;
    __resetUserAiSettingsMemoryForTests();
  });

  it("GET returns platform defaults without secrets", async () => {
    const res = await GET(new NextRequest("http://localhost:3000/api/ai/settings"));
    expect(res.status).toBe(200);
    const data = (await res.json()) as { settings?: { mode?: string; has_api_key?: boolean } };
    expect(data.settings?.mode).toBe("platform");
    expect(data.settings?.has_api_key).toBe(false);
  });

  it("PUT saves BYOK self-hosted settings and DELETE clears them", async () => {
    const putRes = await PUT(
      new NextRequest("http://localhost:3000/api/ai/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "byok",
          byok_provider: "openai_compatible",
          api_key: "sk-runpod-user-key-xyz",
          base_url: "https://api.runpod.ai/v1",
          custom_model: "qwen2.5-72b",
        }),
      })
    );
    expect(putRes.status).toBe(200);
    const putData = (await putRes.json()) as {
      settings?: { mode?: string; has_api_key?: boolean; key_hint?: string; base_url?: string };
    };
    expect(putData.settings?.mode).toBe("byok");
    expect(putData.settings?.has_api_key).toBe(true);
    expect(putData.settings?.key_hint).toMatch(/••••/);
    expect(JSON.stringify(putData)).not.toMatch(/sk-runpod-user-key/);

    const delRes = await DELETE(new NextRequest("http://localhost:3000/api/ai/settings", { method: "DELETE" }));
    expect(delRes.status).toBe(200);
    const delData = (await delRes.json()) as { settings?: { mode?: string; has_api_key?: boolean } };
    expect(delData.settings?.mode).toBe("platform");
    expect(delData.settings?.has_api_key).toBe(false);
  });
});
