/**
 * Public pricing tiers for Seeknimbly AI.
 * Free = 1,000 agent credits (no card). Paid plans are monthly subscriptions.
 */
export type PlanId = "free" | "starter" | "growth" | "scale" | "enterprise";

export type PlanDefinition = {
  id: PlanId;
  name: string;
  priceLabel: string;
  period: string;
  priceCents: number | null;
  desc: string;
  features: string[];
  highlight?: boolean;
  cta: string;
  /** Env var holding the Stripe Price ID for this paid plan (optional fallback to STRIPE_PRICE_ID). */
  stripeEnvKey?: string;
};

export const PLANS: PlanDefinition[] = [
  {
    id: "free",
    name: "Free",
    priceLabel: "$0",
    period: "",
    priceCents: 0,
    desc: "Verify your corporate email and test the AI agents with no card.",
    features: [
      "1,000 AI agent credits",
      "Corporate email verification",
      "Full agent workspace access",
      "No credit card required",
    ],
    cta: "Start free",
  },
  {
    id: "starter",
    name: "Starter",
    priceLabel: "$25",
    period: "/mo",
    priceCents: 2500,
    desc: "Keep using agents after free credits — ideal for early teams.",
    features: [
      "Unlimited agent usage",
      "US + Canada coverage",
      "Email support",
      "Cancel anytime",
    ],
    cta: "Get Starter",
    stripeEnvKey: "STRIPE_PRICE_ID_STARTER",
  },
  {
    id: "growth",
    name: "Growth",
    priceLabel: "$50",
    period: "/mo",
    priceCents: 5000,
    desc: "For growing teams that need proactive AI + human oversight.",
    features: [
      "Everything in Starter",
      "Priority support",
      "Benefits + compliance agents",
      "Board-ready reports",
    ],
    highlight: true,
    cta: "Get Growth",
    stripeEnvKey: "STRIPE_PRICE_ID_GROWTH",
  },
  {
    id: "scale",
    name: "Scale",
    priceLabel: "$150",
    period: "/mo",
    priceCents: 15000,
    desc: "Higher volume and faster response for scaling companies.",
    features: [
      "Everything in Growth",
      "Higher priority SLA",
      "Advanced compliance monitoring",
      "Dedicated onboarding help",
    ],
    cta: "Get Scale",
    stripeEnvKey: "STRIPE_PRICE_ID_SCALE",
  },
  {
    id: "enterprise",
    name: "Enterprise",
    priceLabel: "Custom",
    period: "",
    priceCents: null,
    desc: "Custom security, SSO, and volume pricing for larger organizations.",
    features: [
      "Custom contract & pricing",
      "SSO / security review",
      "Dedicated success partner",
      "Volume agent capacity",
    ],
    cta: "Contact sales",
  },
];

export const PAID_PLAN_IDS = ["starter", "growth", "scale"] as const;
export type PaidPlanId = (typeof PAID_PLAN_IDS)[number];

export function isPaidPlanId(value: string): value is PaidPlanId {
  return (PAID_PLAN_IDS as readonly string[]).includes(value);
}

/** Resolve Stripe price id for a paid plan (falls back to STRIPE_PRICE_ID). */
export function resolveStripePriceId(plan: PaidPlanId): string | null {
  const def = PLANS.find((p) => p.id === plan);
  if (def?.stripeEnvKey) {
    const specific = process.env[def.stripeEnvKey]?.trim();
    if (specific) return specific;
  }
  return process.env.STRIPE_PRICE_ID?.trim() || null;
}
