import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";

/**
 * BFF proxy seam to the Nimble FastAPI backend.
 * Disabled until REGULATORY_API_URL is configured. Preserves NextAuth session gating.
 */
export async function POST(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  if (!token?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const base = process.env.REGULATORY_API_URL;
  if (!base) {
    return NextResponse.json(
      {
        error: "regulatory_backend_unconfigured",
        message:
          "Nimble regulatory backend is not configured for this deployment. Set REGULATORY_API_URL to enable.",
      },
      { status: 503 }
    );
  }

  const body = await req.json();
  const upstream = await fetch(`${base.replace(/\/$/, "")}/api/v1/nimble/query`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Dev-User": String(token.sub || token.email),
      "X-Dev-Tenant": String(token.email),
      "X-Request-ID": req.headers.get("x-request-id") || crypto.randomUUID(),
    },
    body: JSON.stringify({ ...body, is_synthetic: true }),
  });

  const data = await upstream.json().catch(() => ({}));
  return NextResponse.json(data, { status: upstream.status });
}
