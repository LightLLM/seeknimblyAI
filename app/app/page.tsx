"use client";

import { useSession, signOut } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ChatPage } from "../ChatPage";
import { FREE_TRIAL_CREDITS } from "@/lib/credits-constants";
import { PLANS, type PaidPlanId } from "@/lib/plans";

type SubState = {
  subscription: { status: string; trial_end: string | null; current_period_end: string | null; has_customer: boolean } | null;
  canAccess: boolean;
  credits_remaining?: number;
  access_reason?: string;
} | null;

function AppPageInner() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [subState, setSubState] = useState<SubState>(null);
  const [checkoutLoading, setCheckoutLoading] = useState<string | null>(null);
  const [portalLoading, setPortalLoading] = useState(false);
  const [verifiedBanner, setVerifiedBanner] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/");
    }
  }, [status, router]);

  useEffect(() => {
    if (searchParams.get("verified") === "1") {
      setVerifiedBanner(true);
      const t = window.setTimeout(() => setVerifiedBanner(false), 5000);
      return () => window.clearTimeout(t);
    }
  }, [searchParams]);

  useEffect(() => {
    if (status !== "authenticated" || !session) return;
    fetch("/api/subscription")
      .then((r) => r.json())
      .then((data) =>
        setSubState({
          subscription: data.subscription,
          canAccess: data.canAccess ?? false,
          credits_remaining: data.credits_remaining,
          access_reason: data.access_reason,
        })
      )
      .catch(() => setSubState({ subscription: null, canAccess: false }));
  }, [status, session]);

  async function handleStartPaid(plan: PaidPlanId) {
    setCheckoutLoading(plan);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      const data = await res.json();
      if (data.url) window.location.href = data.url;
      else setCheckoutLoading(null);
    } catch {
      setCheckoutLoading(null);
    }
  }

  async function handleBilling() {
    setPortalLoading(true);
    try {
      const res = await fetch("/api/stripe/portal", { method: "POST" });
      const data = await res.json();
      if (data.url) window.location.href = data.url;
      setPortalLoading(false);
    } catch {
      setPortalLoading(false);
    }
  }

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg)]">
        <p className="text-[var(--text-tertiary)] text-[15px]">Loading…</p>
      </div>
    );
  }

  if (!session) {
    return null;
  }

  const loadingSub = subState === null;
  const canAccess = subState?.canAccess ?? false;
  const credits = subState?.credits_remaining;
  const exhausted = subState?.access_reason === "exhausted";
  const paidPlans = PLANS.filter((p) => p.id === "starter" || p.id === "growth" || p.id === "scale");

  if (!loadingSub && !canAccess) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[var(--bg)] px-4 py-10">
        <div className="w-full max-w-3xl rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-8">
          <h1 className="text-[22px] font-semibold text-[var(--text)] mb-2 text-center">
            {exhausted ? "Free credits used up" : "Complete your free trial setup"}
          </h1>
          <p className="text-[15px] text-[var(--text-secondary)] mb-8 text-center max-w-xl mx-auto">
            {exhausted
              ? `You've used your ${FREE_TRIAL_CREDITS.toLocaleString()} free AI agent credits. Choose a monthly plan to keep using Seeknimbly AI.`
              : "Verify your corporate email from the landing page to unlock free testing credits. Once those are used, pick a monthly plan to continue."}
          </p>

          <div className="grid gap-4 sm:grid-cols-3 mb-6">
            {paidPlans.map((plan) => (
              <div
                key={plan.id}
                className={`rounded-xl border p-5 flex flex-col ${
                  plan.highlight
                    ? "border-[var(--brand-deep)] bg-[var(--brand-deep)] text-white"
                    : "border-[var(--border)] bg-[var(--background)]"
                }`}
              >
                <div className="text-[12px] font-semibold uppercase tracking-wide opacity-70 mb-1">{plan.name}</div>
                <div className="text-[28px] font-semibold mb-1">
                  {plan.priceLabel}
                  <span className="text-[14px] font-normal opacity-70">{plan.period}</span>
                </div>
                <p className={`text-[13px] mb-4 flex-1 ${plan.highlight ? "text-white/80" : "text-[var(--text-secondary)]"}`}>
                  {plan.desc}
                </p>
                <button
                  type="button"
                  onClick={() => handleStartPaid(plan.id as PaidPlanId)}
                  disabled={!!checkoutLoading}
                  className={`w-full h-10 rounded-lg text-[14px] font-medium disabled:opacity-50 ${
                    plan.highlight
                      ? "bg-white text-[var(--brand-deep)]"
                      : "bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)]"
                  }`}
                >
                  {checkoutLoading === plan.id ? "Redirecting…" : plan.cta}
                </button>
              </div>
            ))}
          </div>

          <p className="text-center text-[12px] text-[var(--text-tertiary)] mb-4">
            Enterprise / custom pricing:{" "}
            <a href="/?contact=1" className="text-[var(--brand-secondary)] underline">
              contact sales
            </a>
          </p>

          <div className="text-center">
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: "/" })}
              className="text-[13px] text-[var(--text-tertiary)] hover:text-[var(--text)]"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      {verifiedBanner && (
        <div className="shrink-0 bg-[var(--brand-light)] border-b border-[var(--border)] px-4 py-2 text-center text-[13px] text-[var(--brand-navy)]">
          Email verified — you have {FREE_TRIAL_CREDITS.toLocaleString()} free AI agent credits to start testing.
        </div>
      )}
      <header className="shrink-0 flex items-center justify-between h-12 px-4 border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="flex items-center gap-3">
          <span className="text-[13px] font-medium text-[var(--text)]">Seeknimbly AI</span>
          {typeof credits === "number" && subState?.access_reason === "credits" && (
            <span className="text-[12px] text-[var(--text-tertiary)]">
              {credits.toLocaleString()} free credits left
            </span>
          )}
          {subState?.access_reason === "paid" && (
            <span className="text-[12px] text-[var(--text-tertiary)]">Paid plan</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {subState?.subscription?.has_customer && (
            <button
              type="button"
              onClick={handleBilling}
              disabled={portalLoading}
              className="px-3 py-2 rounded-lg text-[13px] font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)] disabled:opacity-50"
            >
              {portalLoading ? "Opening…" : "Billing"}
            </button>
          )}
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/" })}
            className="px-3 py-2 rounded-lg text-[13px] font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)] transition-colors"
          >
            Sign out
          </button>
        </div>
      </header>
      <main className="flex flex-1 min-h-0 overflow-hidden">
        {loadingSub ? (
          <div className="flex items-center justify-center flex-1">
            <p className="text-[var(--text-tertiary)] text-[15px]">Loading…</p>
          </div>
        ) : (
          <ChatPage />
        )}
      </main>
    </div>
  );
}

export default function AppPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[var(--bg)]">
          <p className="text-[var(--text-tertiary)] text-[15px]">Loading…</p>
        </div>
      }
    >
      <AppPageInner />
    </Suspense>
  );
}
