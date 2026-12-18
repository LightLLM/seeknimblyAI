import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { consumeCreditIfNeeded, getAccessState } from "@/lib/credits";

const secret = process.env.NEXTAUTH_SECRET;

function paymentRequired(reason: string) {
  return NextResponse.json(
    {
      error:
        reason === "exhausted"
          ? "Your free credits are used up. Add a payment method to continue."
          : "Start a free trial from the landing page to access the app.",
      credits_remaining: 0,
      requires_payment: reason === "exhausted",
    },
    { status: 402 }
  );
}

/**
 * Ensure the caller is signed in and has free credits or a paid plan.
 * Deducts one credit for free-trial users.
 */
export async function requireAccessOrCredit(
  req: NextRequest
): Promise<{ email: string; credits_remaining: number } | NextResponse> {
  if (!secret) {
    return NextResponse.json({ error: "Server misconfiguration" }, { status: 500 });
  }

  const token = await getToken({ req, secret });
  if (!token?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const email = (token.email as string).trim().toLowerCase();
  const result = await consumeCreditIfNeeded(email);

  if (!result.allowed) {
    return paymentRequired(result.reason);
  }

  return { email, credits_remaining: result.credits_remaining };
}

/** Auth + access check without consuming a credit (e.g. continuing an agent run). */
export async function requireAccessOnly(
  req: NextRequest
): Promise<{ email: string; credits_remaining: number } | NextResponse> {
  if (!secret) {
    return NextResponse.json({ error: "Server misconfiguration" }, { status: 500 });
  }

  const token = await getToken({ req, secret });
  if (!token?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const email = (token.email as string).trim().toLowerCase();
  const access = await getAccessState(email);
  if (!access.canAccess) {
    return paymentRequired(access.reason);
  }

  return { email, credits_remaining: access.credits_remaining };
}
