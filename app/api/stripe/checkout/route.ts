import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { getStripe } from "@/lib/stripe";
import { isPaidPlanId, resolveStripePriceId, type PaidPlanId } from "@/lib/plans";

const secret = process.env.NEXTAUTH_SECRET;
const baseUrl = process.env.NEXTAUTH_URL ?? process.env.SITE_URL ?? "http://localhost:3000";

export async function POST(req: NextRequest) {
  if (!secret) {
    return NextResponse.json({ error: "Server misconfiguration" }, { status: 500 });
  }

  const token = await getToken({ req, secret });
  if (!token?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let plan: PaidPlanId = "starter";
  try {
    const body = await req.json().catch(() => ({}));
    if (body?.plan && typeof body.plan === "string" && isPaidPlanId(body.plan)) {
      plan = body.plan;
    }
  } catch {
    // default starter
  }

  const priceId = resolveStripePriceId(plan);
  if (!priceId) {
    return NextResponse.json(
      {
        error:
          "Server misconfiguration: Stripe price not set. Configure STRIPE_PRICE_ID or STRIPE_PRICE_ID_STARTER / _GROWTH / _SCALE.",
      },
      { status: 500 }
    );
  }

  const email = (token.email as string).trim().toLowerCase();

  try {
    const session = await getStripe().checkout.sessions.create({
      mode: "subscription",
      customer_email: email,
      line_items: [{ price: priceId, quantity: 1 }],
      metadata: { plan },
      // Free testing uses 1,000 credits (no card). Checkout starts paid monthly access.
      success_url: `${baseUrl}/app?checkout=success&plan=${plan}`,
      cancel_url: `${baseUrl}/app?checkout=cancelled`,
    });

    if (!session.url) {
      return NextResponse.json({ error: "Failed to create checkout session" }, { status: 500 });
    }

    return NextResponse.json({ url: session.url, plan });
  } catch (e) {
    console.error("[stripe/checkout]", e);
    return NextResponse.json({ error: "Failed to create checkout session" }, { status: 500 });
  }
}
