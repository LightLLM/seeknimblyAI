# Architecture — Nimble Regulatory Intelligence Engine

**Phase:** A (foundation + BC vertical-slice scaffolding)  
**Status:** Design and scaffolding only. Not production-deployed.  
**Claims:** This document does **not** assert SOC 2 certification, GDPR compliance, or validated legal completeness.

## 1. Context

SeeknimblyAI today is a Next.js 14 application (NextAuth, Supabase, Stripe, OpenAI agents) deployed on Vercel. That product remains the browser-facing surface.

Phase A adds a separate Python FastAPI service under `backend/` — the **Nimble Regulatory Intelligence Engine** — as a synthetic educational sandbox for hypothetical HR regulatory scenarios across Canada and the United States. It is **not** a production HRIS, payroll processor, employment decision engine, or autonomous legal advisor.

## 2. High-level system view

```
Browser
  │
  ▼
Next.js 14 (Vercel)  ← existing product (auth, billing, HR agents, UI)
  │  BFF proxy routes (planned: app/api/regulatory/**)
  ▼
FastAPI Nimble API (local / non-prod only in Phase A)
  │
  ├─ Security / privacy middleware
  ├─ Inference pipeline (abstention-first)
  ├─ Deterministic rules engine (DRAFT rules only)
  ├─ Synthetic sandbox (employees, payroll, companies)
  ├─ Regulatory registries (sources, citations, coverage)
  └─ Postgres (schema scaffolding; evidence store not populated)
```

**Hard integration rule:** Do not call FastAPI directly from the browser in production. Keep Next.js as the BFF for auth, session, and billing. Do not deploy the FastAPI backend to production in Phase A.

## 3. Modular monolith

The backend is a **modular monolith** (see [ADR 0001](adr/0001-modular-monolith.md)):

| Module | Responsibility |
|--------|----------------|
| `api/` | Versioned HTTP routes (`/api/v1/...`) |
| `security/` | Auth claims, tenant context, rate limits, audit, guardrails |
| `privacy/` | Inventory, retention, export/deletion stubs |
| `inference/` | Intent, jurisdiction, abstention, answer composition |
| `rules/` | Typed rule registry + deterministic calculation dispatch |
| `regulatory/` | Source/citation/coverage registries, ingestion scaffolding |
| `retrieval/` | Hybrid search stubs (not wired) |
| `sandbox/` | Synthetic scenario generation + isolation invariants |
| `agents/` | Specialist agent stubs routed via orchestrator |
| `models/` / `schemas/` | SQLAlchemy entities + Pydantic contracts |
| `workers/` / `workflows/` | Reserved for Temporal (not started) |

## 4. Existing product boundary

**Preserve and do not rewrite:**

- Next.js App Router UI and existing agent chat/stream APIs
- NextAuth credentials / magic link flows
- Supabase persistence for ATS, CRM, billing, audit (product side)
- Stripe trial/billing
- Vercel deployment of the frontend

**Add later (not required for Phase A completeness):**

- Authenticated BFF proxy under `app/api/regulatory/**` forwarding to Nimble
- Shared tenant identity mapping from NextAuth session → JWT claims for FastAPI

## 5. Runtime characteristics (Phase A)

| Concern | Phase A reality |
|---------|-----------------|
| Auth | `dev` headers or trusted internal JWT from BFF; OIDC/MFA not started |
| Model provider | `mock` by default; LiteLLM gateway deferred |
| Network egress | Default-deny for inference runtime (`allow_network_egress=false`) |
| Live HRIS/payroll connectors | Explicitly disabled (`LIVE_CONNECTORS_ENABLED = False`) |
| Legal rules | DRAFT placeholders only; empty parameters; abstain / `NO_ACTIVE_RULE` |
| Evidence / citations | Registries exist; no reviewed document versions published |
| Retrieval | Module stubs; pgvector/FTS not wired |
| Temporal workers | Lifespan yields without workers |
| Infra as code | Terraform templates only — do not apply without approval |

## 6. Data stores

- **Postgres** (async SQLAlchemy + Alembic): synthetic scenarios, draft rules metadata, coverage state, audit-oriented tables. Phase A may run some read-only routes without a populated DB.
- **Knowledge tree** (`knowledge/`): discovery seeds and BC README — not authoritative extracted law.
- **Supabase (frontend product):** unchanged; not the Nimble evidence store.

## 7. Safety posture

1. **Synthetic-only:** Non-synthetic queries are rejected or forced synthetic.
2. **Abstention:** When approved evidence is missing, answers abstain rather than invent law.
3. **Deterministic math for money/time:** LLM must not invent statutory thresholds (see [ADR 0003](adr/0003-deterministic-rules-over-llm-math.md)).
4. **Sandbox isolation:** No live connector allowlist (see [ADR 0004](adr/0004-synthetic-sandbox-isolation.md)).
5. **Honest compliance docs:** Control matrices track readiness work, not certifications.

## 8. Related docs

- [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md)
- [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md)
- [DATA_FLOW.md](DATA_FLOW.md)
- [THREAT_MODEL.md](THREAT_MODEL.md)
- [REGULATORY_COVERAGE.md](REGULATORY_COVERAGE.md)
- [SECURITY_CONTROLS.md](SECURITY_CONTROLS.md)
- [PRIVACY_CONTROLS.md](PRIVACY_CONTROLS.md)
