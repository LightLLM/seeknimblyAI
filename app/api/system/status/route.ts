import { NextResponse } from "next/server";
import { listEnabledOAuthProviders } from "@/lib/auth/options";
import { describeAiStack } from "@/lib/ai/provider";
import { FREE_TRIAL_CREDITS } from "@/lib/credits-constants";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Engineering connectivity snapshot (no secrets).
 * Safe to expose in staging; does not leak API keys.
 * Must be dynamic so runtime env (OpenAI/Resend/etc.) is reflected.
 */
export async function GET() {
  const supabaseConfigured = !!(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
  );
  const resendConfigured = !!process.env.RESEND_API_KEY;
  const stripeConfigured = !!process.env.STRIPE_SECRET_KEY;
  const regulatoryUrl = process.env.REGULATORY_API_URL || null;

  return NextResponse.json({
    ok: true,
    free_trial_credits: FREE_TRIAL_CREDITS,
    auth: {
      oauth_enabled: listEnabledOAuthProviders(),
      credentials_admin: !!(process.env.AUTH_EMAIL && process.env.AUTH_PASSWORD),
      nextauth_url: process.env.NEXTAUTH_URL || null,
    },
    ai: describeAiStack(),
    data: {
      supabase: supabaseConfigured,
      resend: resendConfigured,
      stripe: stripeConfigured,
    },
    backend: {
      regulatory_api_url: regulatoryUrl,
      note: regulatoryUrl
          ? "Next BFF can proxy to FastAPI when regulatory routes are deployed."
        : "Regulatory FastAPI BFF not configured on this deployment (REGULATORY_API_URL unset).",
    },
  });
}
