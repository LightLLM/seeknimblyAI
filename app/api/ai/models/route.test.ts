/**
 * @jest-environment node
 */
import { NextRequest } from "next/server";
import { GET } from "@/app/api/ai/models/route";

describe("GET /api/ai/models", () => {
  const orig = process.env;

  afterEach(() => {
    process.env = { ...orig };
  });

  it("returns open-source and proprietary options without secrets", async () => {
    process.env = { ...orig, OPENAI_API_KEY: "sk-test-models-aaaa", OPENROUTER_API_KEY: "sk-or-test" };
    const req = new NextRequest("http://localhost:3000/api/ai/models");
    const res = await GET(req);
    expect(res.status).toBe(200);
    const data = (await res.json()) as {
      ok?: boolean;
      models?: Array<{ id: string; openSource: boolean; available: boolean }>;
      open_source_count?: number;
    };
    expect(data.ok).toBe(true);
    expect((data.open_source_count ?? 0) >= 5).toBe(true);
    expect(data.models?.some((m) => m.id === "llama-3.3-70b" && m.openSource)).toBe(true);
    expect(data.models?.some((m) => m.id === "custom-self-hosted")).toBe(true);
    expect(JSON.stringify(data)).not.toMatch(/sk-test|sk-or-test/);
  });
});
