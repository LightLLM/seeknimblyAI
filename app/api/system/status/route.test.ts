/**
 * @jest-environment node
 */
import { GET } from "@/app/api/system/status/route";

describe("GET /api/system/status", () => {
  const orig = process.env;

  afterEach(() => {
    process.env = { ...orig };
  });

  it("reports AI unconfigured when OPENAI_API_KEY is empty", async () => {
    process.env = { ...orig, OPENAI_API_KEY: "" };
    delete process.env.ANTHROPIC_API_KEY;
    delete process.env.OPENROUTER_API_KEY;
    delete process.env.AZURE_OPENAI_API_KEY;
    const res = await GET();
    expect(res.status).toBe(200);
    const data = (await res.json()) as {
      ok?: boolean;
      ai?: { active: string | null; configured: string[] };
      free_trial_credits?: number;
    };
    expect(data.ok).toBe(true);
    expect(data.free_trial_credits).toBe(1000);
    expect(data.ai?.active).toBeNull();
    expect(data.ai?.configured ?? []).toEqual([]);
  });

  it("reports openai when a key is present (without leaking the key)", async () => {
    process.env = {
      ...orig,
      OPENAI_API_KEY: "sk-test-status-aaaaaaaaaaaa",
      AI_PROVIDER: "openai",
      OPENAI_MODEL: "gpt-4o",
    };
    const res = await GET();
    const data = (await res.json()) as {
      ai?: { active: { provider?: string; apiKey?: string; model?: string } | null; configured: string[] };
    };
    expect(data.ai?.configured).toContain("openai");
    expect(data.ai?.active?.provider).toBe("openai");
    expect(JSON.stringify(data)).not.toContain("sk-test-status");
  });
});

