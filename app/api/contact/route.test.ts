/**
 * @jest-environment node
 */
import { POST } from "@/app/api/contact/route";
import { NextRequest } from "next/server";
import { __resetContactStoreForTests, listContactLocal } from "@/lib/contactStore";

jest.mock("resend", () => ({
  Resend: jest.fn().mockImplementation(() => ({
    emails: {
      send: jest.fn().mockResolvedValue({ error: null }),
    },
  })),
}));

function buildRequest(body: unknown): NextRequest {
  return new NextRequest("http://localhost:3000/api/contact", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

const validBody = {
  name: "Alex Founder",
  email: "alex@acme.com",
  company: "Acme",
  message: "Interested in enterprise pricing for our HR team.",
};

describe("POST /api/contact", () => {
  const origEnv = process.env;

  beforeEach(() => {
    process.env = { ...origEnv };
    delete process.env.RESEND_API_KEY;
    __resetContactStoreForTests();
  });

  afterEach(() => {
    process.env = origEnv;
  });

  it("accepts a valid contact message in development without Resend", async () => {
    process.env.NODE_ENV = "development";
    delete process.env.ALLOW_LOCAL_TRIAL;
    const res = await POST(buildRequest(validBody));
    expect(res.status).toBe(200);
    const data = (await res.json()) as { ok?: boolean; local_mode?: boolean };
    expect(data.ok).toBe(true);
    expect(data.local_mode).toBe(true);
    expect(listContactLocal()).toHaveLength(1);
    expect(listContactLocal()[0]?.email).toBe("alex@acme.com");
  });

  it("accepts contact when NODE_ENV=production but ALLOW_LOCAL_TRIAL=1 (next start)", async () => {
    process.env.NODE_ENV = "production";
    process.env.ALLOW_LOCAL_TRIAL = "1";
    const res = await POST(buildRequest(validBody));
    expect(res.status).toBe(200);
    const data = (await res.json()) as { ok?: boolean; message?: string };
    expect(data.ok).toBe(true);
    expect(data.message).toMatch(/Local mode/i);
    expect(listContactLocal()).toHaveLength(1);
  });

  it("fails with email-not-configured in production without ALLOW_LOCAL_TRIAL or Resend", async () => {
    process.env.NODE_ENV = "production";
    delete process.env.ALLOW_LOCAL_TRIAL;
    delete process.env.RESEND_API_KEY;
    const res = await POST(buildRequest(validBody));
    expect(res.status).toBe(500);
    const data = (await res.json()) as { error?: string };
    expect(data.error).toMatch(/email not configured/i);
    expect(listContactLocal()).toHaveLength(0);
  });

  it("rejects short messages", async () => {
    process.env.NODE_ENV = "development";
    const res = await POST(
      buildRequest({
        name: "Alex",
        email: "alex@acme.com",
        message: "Hi",
      })
    );
    expect(res.status).toBe(400);
  });

  it("rejects invalid email", async () => {
    process.env.NODE_ENV = "development";
    const res = await POST(
      buildRequest({
        name: "Alex",
        email: "not-an-email",
        message: "Please get in touch about Seeknimbly.",
      })
    );
    expect(res.status).toBe(400);
  });
});
