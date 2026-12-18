import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { getAccessState } from "@/lib/credits";

export async function GET(req: NextRequest) {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Server misconfiguration" }, { status: 500 });
  }

  const token = await getToken({ req, secret });
  if (!token?.email) {
    return NextResponse.json({ subscription: null }, { status: 200 });
  }

  const userEmail = (token.email as string).toLowerCase();
  const access = await getAccessState(userEmail);

  let hasCustomer = false;
  let status = access.has_paid ? "active" : access.reason === "credits" ? "trialing" : "none";
  let trialEnd: string | null = null;
  let periodEnd: string | null = null;

  if (access.is_admin) {
    return NextResponse.json({
      subscription: {
        status: "active",
        trial_end: null,
        current_period_end: null,
        has_customer: false,
      },
      canAccess: true,
      credits_remaining: access.credits_remaining,
      access_reason: access.reason,
    });
  }

  try {
    const { getSupabaseAdmin } = await import("@/lib/supabase");
    const supabase = getSupabaseAdmin();
    const { data } = await supabase
      .from("subscriptions")
      .select("status, trial_end, current_period_end, stripe_customer_id")
      .eq("email", userEmail)
      .maybeSingle();

    if (data) {
      status = data.status;
      trialEnd = data.trial_end;
      periodEnd = data.current_period_end;
      hasCustomer = !!data.stripe_customer_id;
    }
  } catch {
    // Supabase optional for credit-only local demos
  }

  return NextResponse.json({
    subscription: {
      status,
      trial_end: trialEnd,
      current_period_end: periodEnd,
      has_customer: hasCustomer,
    },
    canAccess: access.canAccess,
    credits_remaining: access.credits_remaining,
    access_reason: access.reason,
  });
}
