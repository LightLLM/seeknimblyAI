/**
 * @jest-environment node
 */
import { POST } from "@/app/api/trial/route";
import { NextRequest } from "next/server";
import { __resetMemoryTrialsForTests } from "@/lib/trialStore";
import { __resetMemoryAccountsForTests } from "@/lib/credits";

function buildRequest(body: unknown): NextRequest {
  return new NextRequest("http://localhost:3000/api/trial", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("POST /api/trial", () => {
  const origEnv = process.env;

  beforeEach(() => {
    process.env = { ...origEnv, NODE_ENV: "test", NEXTAUTH_URL: "http://localhost:3000" };
    delete process.env.RESEND_API_KEY;
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    __resetMemoryTrialsForTests();
    __resetMemoryAccountsForTests();
  });

  afterEach(() => {
    process.env = origEnv;
  });

  it("rejects free email domains", async () => {
    const res = await POST(
      buildRequest({
        email: "a@gmail.com",
        first_name: "A",
        last_name: "User",
        company_name: "Acme",
        phone: "+15551234567",
      })
    );
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toMatch(/corporate/i);
  });

  it("rejects undeliverable .test addresses", async () => {
    const res = await POST(
      buildRequest({
        email: "jordan.lee@acmecorp.test",
        first_name: "Jordan",
        last_name: "Lee",
        company_name: "Acme Corp",
        phone: "+15550102200",
      })
    );
    expect(res.status).toBe(400);
  });

  it("rejects missing organization", async () => {
    const res = await POST(
      buildRequest({
        email: "hr@acme.com",
        first_name: "Pat",
        last_name: "Lee",
        company_name: "",
        phone: "+15551234567",
      })
    );
    expect(res.status).toBe(400);
  });

  it("creates local magic link when Resend is not configured", async () => {
    const res = await POST(
      buildRequest({
        email: "hr@acmecorp.com",
        first_name: "Jordan",
        last_name: "Lee",
        company_name: "Acme Corp",
        phone: "+1 555 0199",
      })
    );
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.ok).toBe(true);
    expect(data.local_mode).toBe(true);
    expect(data.magic_link).toMatch(/\/auth\/verify\?token=/);
    expect(data.credits).toBe(1000);
  });
});
