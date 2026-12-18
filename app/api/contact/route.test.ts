/**
 * @jest-environment node
 */
import { POST } from "@/app/api/contact/route";
import { NextRequest } from "next/server";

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

describe("POST /api/contact", () => {
  const origEnv = process.env;

  beforeEach(() => {
    process.env = { ...origEnv };
    delete process.env.RESEND_API_KEY;
    process.env.NODE_ENV = "development";
  });

  afterEach(() => {
    process.env = origEnv;
  });

  it("accepts a valid contact message in local mode", async () => {
    const res = await POST(
      buildRequest({
        name: "Alex Founder",
        email: "alex@acme.com",
        company: "Acme",
        message: "Interested in enterprise pricing for our HR team.",
      })
    );
    expect(res.status).toBe(200);
    const data = (await res.json()) as { ok?: boolean };
    expect(data.ok).toBe(true);
  });

  it("rejects short messages", async () => {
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
