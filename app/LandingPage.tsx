"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FREE_TRIAL_CREDITS } from "@/lib/credits-constants";
import { PLANS as PRICING_PLANS } from "@/lib/plans";

const GOOGLE_FONTS = `
  @import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,500;0,9..144,700;0,9..144,800;1,9..144,500;1,9..144,700&family=Manrope:wght@400;500;600;700&display=swap');
`;

/** Brand palette — mirrors CSS tokens in globals.css / seeknimbly.com blue-and-white. */
const C = {
  primary: "#007BFF",
  secondary: "#0056B3",
  deep: "#003B73",
  navy: "#002244",
  bright: "#3399FF",
  sky: "#66B2FF",
  light: "#E6F2FF",
  bg: "#FFFFFF",
  bgAlt: "#F0F7FF",
  white: "#FFFFFF",
  ink: "#102A43",
  muted: "#64748B",
  line: "#D6E4F0",
  soft: "#E6F2FF",
  success: "#27865B",
};

const FEATURES = [
  {
    title: "Global Registration & Compliance",
    desc: "Multi-state and provincial registration, tax setup, and continuous compliance monitoring across the US and Canada.",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3a15 15 0 010 18M12 3a15 15 0 000 18" />
      </svg>
    ),
  },
  {
    title: "Payroll Management",
    desc: "Accurate, on-time payroll every cycle — withholdings, filings, and corrections handled with human oversight.",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="M3 10h18M8 15h3" />
      </svg>
    ),
  },
  {
    title: "Benefits Administration",
    desc: "Evaluate, enroll, and manage benefits with clear comparisons so your team gets coverage without the chaos.",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M12 21s-7-4.5-7-10a4 4 0 017-2.6A4 4 0 0119 11c0 5.5-7 10-7 10z" />
      </svg>
    ),
  },
  {
    title: "Onboarding & Offboarding",
    desc: "Offer letters, statutory paperwork, equipment checklists, and graceful exits — ready on day one.",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M16 21v-2a4 4 0 00-4-4H7a4 4 0 00-4 4v2" />
        <circle cx="9.5" cy="7" r="3.5" />
        <path d="M19 8v6M16 11h6" />
      </svg>
    ),
  },
  {
    title: "HR Compliance Monitoring",
    desc: "Agentic monitoring for FLSA, ESA, PIPEDA, Bill 96, and more — flagged before they become fines.",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M12 3l8 4v5c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V7l8-4z" />
        <path d="M9 12l2 2 4-4" />
      </svg>
    ),
  },
  {
    title: "HR Back Office",
    desc: "Handbooks, policy updates, performance cycles, and day-to-day people ops — off your plate.",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M4 7h16M4 12h16M4 17h10" />
      </svg>
    ),
  },
];

const STEPS = [
  { n: "01", title: "Connect", desc: "Sync your existing HRIS, payroll, and documents in minutes." },
  { n: "02", title: "Monitor", desc: "AI watches risks, deadlines, and exceptions around the clock." },
  { n: "03", title: "Approve", desc: "You review recommendations — people stay in control." },
  { n: "04", title: "Execute", desc: "Confirm and we complete the work with a full audit trail." },
];

const LOGOS = ["Rippling", "BambooHR", "ADP", "Deel", "Gusto", "Workday"];

const LANDING_CSS = `
  ${GOOGLE_FONTS}
  *, *::before, *::after { box-sizing: border-box; }
  html { scroll-behavior: smooth; }
  #products, #solutions, #trust, #pricing { scroll-margin-top: 88px; }
  @keyframes fadeUp { from { opacity:0; transform:translateY(14px); } to { opacity:1; transform:translateY(0); } }
  @keyframes floatSoft { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }
  @keyframes drawLine { from { stroke-dashoffset: 120; } to { stroke-dashoffset: 0; } }
  @keyframes pulseDot { 0%,100% { transform: scale(1); opacity: 1; } 50% { transform: scale(1.15); opacity: 0.7; } }
  .sn-btn { transition: transform 0.2s ease, background 0.2s ease, box-shadow 0.2s ease; }
  .sn-btn:hover { transform: translateY(-1px); }
  .sn-card { transition: transform 0.25s ease, box-shadow 0.25s ease; }
  .sn-card:hover { transform: translateY(-3px); box-shadow: 0 16px 40px rgba(0,34,68,0.08); }
  .sn-nav a { transition: color 0.2s ease; }
  .sn-nav a:hover { color: ${C.secondary} !important; }
  .sn-btn-primary:hover { background: ${C.deep} !important; border-color: ${C.deep} !important; }
  @media (max-width: 900px) {
    .sn-hero-grid { grid-template-columns: 1fr !important; gap: 40px !important; }
    .sn-features { grid-template-columns: 1fr !important; }
    .sn-steps { grid-template-columns: 1fr 1fr !important; }
    .sn-regions { grid-template-columns: 1fr !important; }
    .sn-pricing { grid-template-columns: 1fr !important; }
    .sn-nav-links { display: none !important; }
  }
  @media (max-width: 560px) {
    .sn-steps { grid-template-columns: 1fr !important; }
    .sn-cta-row { flex-direction: column !important; align-items: stretch !important; }
  }
`;

function HeroGraphic() {
  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        maxWidth: 540,
        margin: "0 auto",
        animation: "floatSoft 7s ease-in-out infinite",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/hero-workspace-3d.png"
        alt="HR workspace interactive demo: Nimble AI Orchestrator connected to Registration, Payroll, Benefits, HR Back Office, Compliance, and Onboarding"
        width={1080}
        height={900}
        style={{
          width: "100%",
          height: "auto",
          display: "block",
          borderRadius: 16,
        }}
      />
    </div>
  );
}

export function LandingPage() {
  const [navScrolled, setNavScrolled] = useState(false);
  const [trialOpen, setTrialOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [localMagicLink, setLocalMagicLink] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactCompany, setContactCompany] = useState("");
  const [contactMessage, setContactMessage] = useState("");
  const [contactLoading, setContactLoading] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);
  const [contactSent, setContactSent] = useState(false);
  const [contactSuccessMessage, setContactSuccessMessage] = useState(
    "Thanks — your message was sent. Our team will get back to you soon."
  );

  useEffect(() => {
    const onScroll = () => setNavScrolled(window.scrollY > 16);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("contact") === "1") {
      setContactOpen(true);
      params.delete("contact");
      const next = params.toString();
      const path = next ? `${window.location.pathname}?${next}` : window.location.pathname;
      window.history.replaceState({}, "", path);
    }
  }, []);

  async function handleTrialSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/trial", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          company_name: companyName.trim(),
          phone: phone.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error ?? "Something went wrong. Please try again.");
        setLoading(false);
        return;
      }
      setSubmitted(true);
      setLocalMagicLink(typeof data?.magic_link === "string" ? data.magic_link : null);
      setTrialOpen(false);
      setEmail("");
      setFirstName("");
      setLastName("");
      setCompanyName("");
      setPhone("");
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const openTrial = () => {
    setError(null);
    setTrialOpen(true);
  };

  const openContact = () => {
    setContactError(null);
    setContactSent(false);
    setContactOpen(true);
  };

  async function handleContactSubmit(e: React.FormEvent) {
    e.preventDefault();
    setContactError(null);
    setContactLoading(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: contactName.trim(),
          email: contactEmail.trim(),
          company: contactCompany.trim() || undefined,
          message: contactMessage.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setContactError(data?.error ?? "Something went wrong. Please try again.");
        setContactLoading(false);
        return;
      }
      setContactSuccessMessage(
        typeof data?.message === "string" && data.message.trim()
          ? data.message
          : "Thanks — your message was sent. Our team will get back to you soon."
      );
      setContactSent(true);
      setContactName("");
      setContactEmail("");
      setContactCompany("");
      setContactMessage("");
    } catch {
      setContactError("Something went wrong. Please try again.");
    } finally {
      setContactLoading(false);
    }
  }

  const primaryBtn: React.CSSProperties = {
    fontFamily: "'Manrope', sans-serif",
    fontSize: 14,
    fontWeight: 700,
    color: C.white,
    background: C.secondary,
    padding: "13px 22px",
    borderRadius: 6,
    border: `1.5px solid ${C.secondary}`,
    cursor: "pointer",
    textDecoration: "none",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
  };

  const secondaryBtn: React.CSSProperties = {
    fontFamily: "'Manrope', sans-serif",
    fontSize: 14,
    fontWeight: 600,
    color: C.secondary,
    background: C.white,
    padding: "13px 22px",
    borderRadius: 6,
    border: `1.5px solid ${C.primary}`,
    cursor: "pointer",
    textDecoration: "none",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
  };

  return (
    <div style={{ background: C.white, minHeight: "100vh", color: C.ink, fontFamily: "'Manrope', sans-serif" }}>
      <style>{LANDING_CSS}</style>

      <nav
        className="sn-nav"
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          zIndex: 100,
          background: navScrolled ? "rgba(255,255,255,0.92)" : C.white,
          backdropFilter: navScrolled ? "blur(12px)" : "none",
          borderBottom: navScrolled ? `1px solid ${C.line}` : "1px solid transparent",
          transition: "all 0.25s ease",
        }}
      >
        <div
          style={{
            maxWidth: 1120,
            margin: "0 auto",
            padding: "0 28px",
            height: 68,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 24,
          }}
        >
          <a href="/" style={{ display: "flex", alignItems: "center", gap: 10, textDecoration: "none" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/seeknimbly-logo.png"
              alt="Seeknimbly"
              width={36}
              height={36}
              style={{ width: 36, height: 36, borderRadius: 8, objectFit: "cover" }}
            />
            <span style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: 20, color: C.navy, letterSpacing: "-0.02em" }}>
              Seeknimbly <span style={{ fontWeight: 500 }}>AI</span>
            </span>
          </a>
          <div className="sn-nav-links" style={{ display: "flex", gap: 28, alignItems: "center" }}>
            {[
              ["Products", "#products"],
              ["Solutions", "#solutions"],
              ["Trust", "#trust"],
              ["Pricing", "#pricing"],
            ].map(([label, href]) => (
              <a key={label} href={href} style={{ fontSize: 14, color: C.navy, textDecoration: "none", fontWeight: 500 }}>
                {label}
              </a>
            ))}
            <Link href="/login" style={{ fontSize: 14, color: C.navy, textDecoration: "none", fontWeight: 500 }}>
              Sign in
            </Link>
          </div>
          <button type="button" className="sn-btn sn-btn-primary" onClick={openTrial} style={{ ...primaryBtn, padding: "10px 16px" }}>
            Start free
          </button>
        </div>
      </nav>

      <section
        style={{
          padding: "120px 28px 72px",
          background: "linear-gradient(135deg, #FFFFFF 0%, #F0F7FF 50%, #E6F2FF 100%)",
        }}
      >
        <div className="sn-hero-grid" style={{ maxWidth: 1120, margin: "0 auto", display: "grid", gridTemplateColumns: "1.05fr 0.95fr", gap: 56, alignItems: "center" }}>
          <div style={{ animation: "fadeUp 0.7s ease both" }}>
            <div
              style={{
                fontSize: 12,
                fontWeight: 700,
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                color: C.secondary,
                marginBottom: 18,
              }}
            >
              The new way to HR operations
            </div>
            <h1
              style={{
                fontFamily: "'Fraunces', serif",
                fontSize: "clamp(40px, 5.4vw, 64px)",
                fontWeight: 800,
                lineHeight: 1.05,
                letterSpacing: "-0.03em",
                color: C.navy,
                marginBottom: 20,
              }}
            >
              Put your HR operations{" "}
              <em style={{ fontStyle: "italic", fontWeight: 500, color: C.primary }}>on autopilot.</em>
            </h1>
            <p style={{ fontSize: 17, lineHeight: 1.65, color: C.muted, maxWidth: 480, marginBottom: 28 }}>
              AI-powered HR for payroll, compliance, and benefits — overseen by people. Start with{" "}
              {FREE_TRIAL_CREDITS.toLocaleString()} free credits via Google, Microsoft, or corporate email — no card
              required.
            </p>
            <div className="sn-cta-row" style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 18 }}>
              <button type="button" className="sn-btn sn-btn-primary" onClick={openTrial} style={primaryBtn}>
                Start free — {FREE_TRIAL_CREDITS.toLocaleString()} credits
              </button>
              <Link href="/login" className="sn-btn" style={secondaryBtn}>
                Sign in with Google / Microsoft
              </Link>
            </div>
            {submitted && (
              <div role="status" style={{ fontSize: 14, color: C.secondary, fontWeight: 600 }}>
                {localMagicLink ? (
                  <>
                    <p style={{ marginBottom: 8 }}>Local trial mode — open this link to verify your email:</p>
                    <a href={localMagicLink} style={{ color: C.primary, wordBreak: "break-all", fontWeight: 600 }}>
                      {localMagicLink}
                    </a>
                  </>
                ) : (
                  <p>Check your corporate inbox to verify your email and unlock your credits.</p>
                )}
              </div>
            )}
          </div>
          <div style={{ animation: "fadeUp 0.8s ease 0.12s both" }}>
            <HeroGraphic />
          </div>
        </div>

        <div style={{ maxWidth: 1120, margin: "56px auto 0", textAlign: "center" }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: C.muted, marginBottom: 18 }}>
            Join 1,000+ customers across America and Canada
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "12px 28px", opacity: 0.55 }}>
            {LOGOS.map((name) => (
              <span key={name} style={{ fontFamily: "'Fraunces', serif", fontSize: 18, fontWeight: 600, color: C.ink }}>
                {name}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section id="products" style={{ padding: "88px 28px", background: C.white }}>
        <div style={{ maxWidth: 1120, margin: "0 auto" }}>
          <h2
            style={{
              fontFamily: "'Fraunces', serif",
              fontSize: "clamp(30px, 4vw, 42px)",
              fontWeight: 700,
              letterSpacing: "-0.02em",
              textAlign: "center",
              marginBottom: 12,
            }}
          >
            Everything your people operations need
          </h2>
          <p style={{ textAlign: "center", color: C.muted, maxWidth: 560, margin: "0 auto 48px", lineHeight: 1.6 }}>
            One agentic workspace for registration, payroll, benefits, and compliance — with humans in the loop.
          </p>
          <div className="sn-features" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 20 }}>
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="sn-card"
                style={{
                  border: `1px solid ${C.line}`,
                  background: C.soft,
                  borderRadius: 14,
                  padding: "28px 24px",
                }}
              >
                <div style={{ color: C.primary, marginBottom: 16 }}>{f.icon}</div>
                <h3 style={{ fontSize: 17, fontWeight: 700, marginBottom: 8, color: C.ink }}>{f.title}</h3>
                <p style={{ fontSize: 14, lineHeight: 1.6, color: C.muted }}>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="solutions" style={{ background: "linear-gradient(135deg, #002244, #003B73)", color: C.white, padding: "88px 28px" }}>
        <div style={{ maxWidth: 1120, margin: "0 auto" }}>
          <h2
            style={{
              fontFamily: "'Fraunces', serif",
              fontSize: "clamp(30px, 4vw, 42px)",
              fontWeight: 700,
              letterSpacing: "-0.02em",
              textAlign: "center",
              marginBottom: 48,
            }}
          >
            AI does the work. People stay in control.
          </h2>
          <div className="sn-steps" style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 24 }}>
            {STEPS.map((s) => (
              <div key={s.n}>
                <div style={{ fontFamily: "'Fraunces', serif", fontSize: 28, fontWeight: 700, opacity: 0.45, marginBottom: 12 }}>
                  {s.n}
                </div>
                <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>{s.title}</h3>
                <p style={{ fontSize: 14, lineHeight: 1.6, opacity: 0.8 }}>{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="trust" style={{ padding: "88px 28px", background: C.white }}>
        <div style={{ maxWidth: 1120, margin: "0 auto" }}>
          <h2
            style={{
              fontFamily: "'Fraunces', serif",
              fontSize: "clamp(30px, 4vw, 42px)",
              fontWeight: 700,
              letterSpacing: "-0.02em",
              textAlign: "center",
              marginBottom: 12,
            }}
          >
            Built for teams without borders.
          </h2>
          <p style={{ textAlign: "center", color: C.muted, maxWidth: 520, margin: "0 auto 40px", lineHeight: 1.6 }}>
            Native coverage for United States and Canadian employment, payroll, and privacy rules.
          </p>
          <div className="sn-regions" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
            {[
              { code: "US", name: "United States", points: ["All 50 states + DC", "FLSA, I-9, multi-state tax", "Federal + state filings"] },
              { code: "CA", name: "Canada", points: ["Federal + provincial ESA", "PIPEDA / Law 25 / PIPA", "Quebec Bill 96 readiness"] },
            ].map((r) => (
              <div
                key={r.code}
                style={{
                  background: C.bgAlt,
                  border: `1px solid ${C.line}`,
                  borderRadius: 16,
                  padding: "36px 32px",
                }}
              >
                <div style={{ fontFamily: "'Fraunces', serif", fontSize: 48, fontWeight: 700, color: C.deep, marginBottom: 8 }}>
                  {r.code}
                </div>
                <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>{r.name}</div>
                <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 8 }}>
                  {r.points.map((p) => (
                    <li key={p} style={{ fontSize: 14, color: C.muted, display: "flex", gap: 8 }}>
                      <span style={{ color: C.primary }}>✓</span> {p}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="pricing" style={{ padding: "88px 28px", background: C.bgAlt }}>
        <div style={{ maxWidth: 960, margin: "0 auto" }}>
          <h2
            style={{
              fontFamily: "'Fraunces', serif",
              fontSize: "clamp(30px, 4vw, 42px)",
              fontWeight: 700,
              letterSpacing: "-0.02em",
              textAlign: "center",
              marginBottom: 12,
            }}
          >
            Grow your team. Not your HR overhead.
          </h2>
          <p style={{ textAlign: "center", color: C.muted, maxWidth: 560, margin: "0 auto 40px", lineHeight: 1.6 }}>
            Free tier includes {FREE_TRIAL_CREDITS.toLocaleString()} AI agent credits. After that, pick a monthly plan — or contact us for enterprise.
          </p>
          <div
            className="sn-pricing"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: 16,
            }}
          >
            {PRICING_PLANS.map((plan) => (
              <div
                key={plan.id}
                style={{
                  background: plan.highlight ? C.deep : C.white,
                  color: plan.highlight ? C.white : C.ink,
                  borderRadius: 16,
                  padding: "28px 22px",
                  border: plan.highlight ? `1px solid ${C.deep}` : `1px solid ${C.line}`,
                  boxShadow: plan.highlight ? "0 20px 48px rgba(0,34,68,0.22)" : "none",
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", opacity: 0.7, marginBottom: 10 }}>
                  {plan.name}
                </div>
                <div style={{ display: "flex", alignItems: "baseline", gap: 4, marginBottom: 12 }}>
                  <span style={{ fontFamily: "'Fraunces', serif", fontSize: 36, fontWeight: 700 }}>{plan.priceLabel}</span>
                  <span style={{ fontSize: 14, opacity: 0.7 }}>{plan.period}</span>
                </div>
                <p style={{ fontSize: 13, lineHeight: 1.55, opacity: 0.85, marginBottom: 20 }}>{plan.desc}</p>
                <ul style={{ listStyle: "none", padding: 0, margin: "0 0 24px", display: "grid", gap: 8, flex: 1 }}>
                  {plan.features.map((f) => (
                    <li key={f} style={{ fontSize: 13, display: "flex", gap: 8 }}>
                      <span aria-hidden="true">✓</span> {f}
                    </li>
                  ))}
                </ul>
                {plan.id === "enterprise" ? (
                  <button
                    type="button"
                    className="sn-btn"
                    onClick={openContact}
                    style={{
                      ...primaryBtn,
                      width: "100%",
                      background: C.white,
                      color: C.deep,
                      borderColor: C.line,
                    }}
                  >
                    {plan.cta}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="sn-btn sn-btn-primary"
                    onClick={openTrial}
                    style={{
                      ...primaryBtn,
                      width: "100%",
                      background: plan.highlight ? C.white : C.secondary,
                      color: plan.highlight ? C.deep : C.white,
                      borderColor: plan.highlight ? C.white : C.secondary,
                    }}
                  >
                    {plan.cta}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section style={{ padding: "96px 28px", background: C.white, textAlign: "center" }}>
        <h2
          style={{
            fontFamily: "'Fraunces', serif",
            fontSize: "clamp(30px, 4vw, 44px)",
            fontWeight: 700,
            letterSpacing: "-0.02em",
            maxWidth: 640,
            margin: "0 auto 28px",
            lineHeight: 1.15,
          }}
        >
          More time for your business. Less time managing HR.
        </h2>
        <button type="button" className="sn-btn sn-btn-primary" onClick={openTrial} style={{ ...primaryBtn, padding: "15px 28px", fontSize: 15 }}>
          Get {FREE_TRIAL_CREDITS.toLocaleString()} free credits
        </button>
      </section>

      <footer style={{ padding: "48px 28px", background: C.navy, color: C.white }}>
        <div
          style={{
            maxWidth: 1120,
            margin: "0 auto",
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            gap: 24,
            alignItems: "flex-start",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/seeknimbly-logo.png" alt="" width={32} height={32} style={{ width: 32, height: 32, borderRadius: 6 }} />
              <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: 18, color: C.white }}>
                Seeknimbly AI
              </div>
            </div>
            <p style={{ fontSize: 14, color: "rgba(255,255,255,0.72)", maxWidth: 320, lineHeight: 1.55 }}>
              Human expertise + intelligent HR operations for teams across America and Canada.
            </p>
          </div>
          <div style={{ fontSize: 13, color: "rgba(255,255,255,0.72)", lineHeight: 1.7 }}>
            British Columbia, Canada
            <br />
            <button
              type="button"
              onClick={openContact}
              style={{
                marginTop: 8,
                background: "none",
                border: "none",
                padding: 0,
                color: C.sky,
                cursor: "pointer",
                fontFamily: "'Manrope', sans-serif",
                fontSize: 13,
                fontWeight: 600,
                textDecoration: "underline",
              }}
            >
              Contact us
            </button>
          </div>
        </div>
      </footer>

      {contactOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 200,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
            background: "rgba(0, 34, 68, 0.55)",
          }}
          aria-modal="true"
          role="dialog"
          aria-labelledby="contact-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setContactOpen(false);
              setContactError(null);
            }
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: 460,
              background: C.white,
              borderRadius: 14,
              padding: 32,
              border: `1px solid ${C.line}`,
              boxShadow: "0 24px 64px rgba(15,61,46,0.2)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
              <h2 id="contact-title" style={{ fontFamily: "'Fraunces', serif", fontSize: 26, fontWeight: 700, color: C.ink }}>
                Contact us
              </h2>
              <button
                type="button"
                onClick={() => {
                  setContactOpen(false);
                  setContactError(null);
                }}
                style={{ padding: 8, border: "none", background: "none", cursor: "pointer", color: C.muted }}
                aria-label="Close"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
            {contactSent ? (
              <div>
                <p style={{ fontSize: 14, color: C.muted, lineHeight: 1.55, marginBottom: 22 }}>
                  {contactSuccessMessage}
                </p>
                <button
                  type="button"
                  className="sn-btn sn-btn-primary"
                  onClick={() => setContactOpen(false)}
                  style={{ ...primaryBtn, width: "100%" }}
                >
                  Close
                </button>
              </div>
            ) : (
              <>
                <p style={{ fontSize: 14, color: C.muted, lineHeight: 1.55, marginBottom: 22 }}>
                  Tell us about your team and we’ll follow up. Enterprise, partnerships, and general questions welcome.
                </p>
                <form onSubmit={handleContactSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  <div>
                    <label htmlFor="contact-name" style={{ display: "block", fontSize: 12, fontWeight: 600, color: C.muted, marginBottom: 6 }}>
                      Name
                    </label>
                    <input
                      id="contact-name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      required
                      disabled={contactLoading}
                      placeholder="Alex Rivera"
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-email" style={{ display: "block", fontSize: 12, fontWeight: 600, color: C.muted, marginBottom: 6 }}>
                      Work email
                    </label>
                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      required
                      disabled={contactLoading}
                      placeholder="you@company.com"
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-company" style={{ display: "block", fontSize: 12, fontWeight: 600, color: C.muted, marginBottom: 6 }}>
                      Company <span style={{ fontWeight: 400 }}>(optional)</span>
                    </label>
                    <input
                      id="contact-company"
                      name="company"
                      type="text"
                      value={contactCompany}
                      onChange={(e) => setContactCompany(e.target.value)}
                      disabled={contactLoading}
                      placeholder="Acme Inc."
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-message" style={{ display: "block", fontSize: 12, fontWeight: 600, color: C.muted, marginBottom: 6 }}>
                      Message
                    </label>
                    <textarea
                      id="contact-message"
                      name="message"
                      value={contactMessage}
                      onChange={(e) => setContactMessage(e.target.value)}
                      required
                      disabled={contactLoading}
                      placeholder="How can we help?"
                      rows={5}
                      style={{ ...inputStyle, resize: "vertical", minHeight: 120 }}
                    />
                  </div>
                  {contactError && (
                    <p style={{ fontSize: 13, color: "#B42318" }} role="alert">
                      {contactError}
                    </p>
                  )}
                  <button
                    type="submit"
                    className="sn-btn sn-btn-primary"
                    disabled={contactLoading}
                    style={{ ...primaryBtn, width: "100%", opacity: contactLoading ? 0.75 : 1 }}
                  >
                    {contactLoading ? "Sending…" : "Send message"}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {trialOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 200,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
            background: "rgba(0, 34, 68, 0.55)",
          }}
          aria-modal="true"
          role="dialog"
          aria-labelledby="trial-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setTrialOpen(false);
              setError(null);
            }
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: 460,
              background: C.white,
              borderRadius: 14,
              padding: 32,
              border: `1px solid ${C.line}`,
              boxShadow: "0 24px 64px rgba(15,61,46,0.2)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
              <h2 id="trial-title" style={{ fontFamily: "'Fraunces', serif", fontSize: 26, fontWeight: 700, color: C.ink }}>
                Start with {FREE_TRIAL_CREDITS.toLocaleString()} free credits
              </h2>
              <button
                type="button"
                onClick={() => {
                  setTrialOpen(false);
                  setError(null);
                }}
                style={{ padding: 8, border: "none", background: "none", cursor: "pointer", color: C.muted }}
                aria-label="Close"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
            <p style={{ fontSize: 14, color: C.muted, lineHeight: 1.55, marginBottom: 22 }}>
              Use your corporate email. We’ll verify it, then unlock the backend so you can test for free. Add a card
              only when you want to extend past your free credits.
            </p>
            <form onSubmit={handleTrialSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label htmlFor="trial-first-name" style={{ display: "block", fontSize: 12, fontWeight: 600, color: C.muted, marginBottom: 6 }}>
                    First name
                  </label>
                  <input
                    id="trial-first-name"
                    name="first_name"
                    type="text"
                    autoComplete="given-name"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    required
                    disabled={loading}
                    placeholder="Alex"
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label htmlFor="trial-last-name" style={{ display: "block", fontSize: 12, fontWeight: 600, color: C.muted, marginBottom: 6 }}>
                    Last name
                  </label>
                  <input
                    id="trial-last-name"
                    name="last_name"
                    type="text"
                    autoComplete="family-name"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    required
                    disabled={loading}
                    placeholder="Rivera"
                    style={inputStyle}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="trial-email" style={{ display: "block", fontSize: 12, fontWeight: 600, color: C.muted, marginBottom: 6 }}>
                  Corporate email
                </label>
                <input
                  id="trial-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={loading}
                  placeholder="you@company.com"
                  style={inputStyle}
                />
              </div>
              <div>
                <label htmlFor="trial-company" style={{ display: "block", fontSize: 12, fontWeight: 600, color: C.muted, marginBottom: 6 }}>
                  Organization name
                </label>
                <input
                  id="trial-company"
                  name="company_name"
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  required
                  disabled={loading}
                  placeholder="Acme Inc."
                  style={inputStyle}
                />
              </div>
              <div>
                <label htmlFor="trial-phone" style={{ display: "block", fontSize: 12, fontWeight: 600, color: C.muted, marginBottom: 6 }}>
                  Phone number
                </label>
                <input
                  id="trial-phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                  disabled={loading}
                  placeholder="+1 (555) 000-0000"
                  style={inputStyle}
                />
              </div>
              {error && (
                <p style={{ fontSize: 13, color: "#B42318" }} role="alert">
                  {error}
                </p>
              )}
              <button type="submit" className="sn-btn sn-btn-primary" disabled={loading} style={{ ...primaryBtn, width: "100%", opacity: loading ? 0.75 : 1 }}>
                {loading ? "Sending verification…" : "Verify email & start testing"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "12px 14px",
  border: `1px solid ${C.line}`,
  borderRadius: 8,
  fontFamily: "'Manrope', sans-serif",
  fontSize: 14,
  color: C.ink,
  background: C.white,
};
