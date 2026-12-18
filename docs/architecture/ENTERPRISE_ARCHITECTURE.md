# Enterprise Architecture — Nimble V2

**Status:** Phase 1–4 foundation (trust boundaries + control APIs).  
**Not production-authorized.** No live customer integrations. No cloud spend without founder approval.

## Audit snapshot (current repository)

| Area | Finding |
|------|---------|
| Frontend | Next.js 14 App Router: landing, trial signup, `/app` chat, approvals, audit |
| Auth | NextAuth credentials + magic-link trial; no OIDC/MFA yet |
| Agent runtime (TS) | Seven OpenAI tool-loop agents; stubs only — **no live HRIS** |
| Regulatory engine | FastAPI `RegulatoryInferenceEngine` (preserved) — abstention-first |
| Database | Supabase (accounts/trials/agents) + Postgres/pgvector schema for Nimble |
| Synthetic sandbox | Scenario generator + DRAFT rules; no production credentials |
| Connectors | Marketing logos only; production connectors **not enabled** |
| Deploy | Vercel frontend; backend Compose local only |
| Gaps | No signed manifests, OPA, credential broker, Mission Control, kill switch (this change begins them) |

## Six governed planes

```
┌──────────────────── CONTROL PLANE ────────────────────┐
│ orgs · identity · agent registry · policy · budgets   │
│ deployment approval · revocation · environments       │
└───────────────┬───────────────────────┬───────────────┘
                │                       │
   ┌────────────▼──────────┐   ┌────────▼───────────────┐
   │ SANDBOX DATA PLANE    │   │ PRODUCTION DATA PLANE  │
   │ synthetic · mock APIs │   │ authorized integrations│
   │ no prod credentials   │   │ separate secrets/net   │
   └────────────┬──────────┘   └────────┬───────────────┘
                │                       │
   ┌────────────▼───────────────────────▼───────────────┐
   │ INTEGRATION GATEWAY (only path to external systems)│
   └────────────────────────┬───────────────────────────┘
                            │
   ┌────────────────────────▼───────────────────────────┐
   │ REGULATORY KNOWLEDGE PLANE (no customer HR data)   │
   └────────────────────────┬───────────────────────────┘
                            │
   ┌────────────────────────▼───────────────────────────┐
   │ TRUST & OBSERVABILITY (audit · traces · incidents) │
   └────────────────────────────────────────────────────┘
```

## Hard rules

- Agents never call customer systems directly or hold raw OAuth tokens.
- Regulatory knowledge index never stores customer conversation/HR data.
- Sandbox and production planes do not share credentials or network routes.
- LLM cannot override policy; policy failure fails closed for protected ops.
- No autonomous hiring, termination, ranking, compensation, emotion recognition, or surveillance.

## Modular monolith mapping

Logical `services/*` and `packages/*` are implemented inside the FastAPI app for MVP, with root folders documenting future extractable boundaries. Live code lives primarily under `backend/app/enterprise/` and `packages/`.
