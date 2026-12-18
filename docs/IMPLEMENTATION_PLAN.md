# Implementation Plan — Nimble Regulatory Intelligence

**Scope discipline:** Phase A delivers foundation + BC scaffolding with DRAFT rules and honest abstention. It does **not** deliver production deployment, live connectors, SOC 2 certification, GDPR compliance attestation, or validated ACTIVE legal rules.

## Goals

1. Stand up a FastAPI modular monolith alongside the existing Next.js product.
2. Enforce synthetic-sandbox isolation and refuse live HRIS/payroll connector paths.
3. Provide typed rule/calculation plumbing that only honors `ACTIVE` rules (none yet).
4. Bootstrap source/citation/coverage registries and BC topic targets.
5. Document architecture, threats, privacy/security controls, and compliance readiness honestly.

## Non-goals (Phase A)

- Deploying Nimble to production or applying paid Terraform.
- Claiming legal accuracy for overtime, vacation, minimum wage, or other topics.
- Connecting real employee/payroll data or third-party HRIS APIs.
- Completing SOC 2 Type I/II or GDPR Article 32 attestation.
- Replacing or rewriting the existing Next.js agent product.

## Phased roadmap

### Phase A — Foundation (current)

| Workstream | Outcome |
|------------|---------|
| API skeleton | Health, query/chat, scenarios, jurisdictions, calculations, coverage, privacy stubs |
| Security middleware | Rate limit, input guardrails, audit middleware, tenant context scaffolding |
| Rules engine | Status lifecycle (`DRAFT` → … → `ACTIVE`); BC overtime example as DRAFT with empty params |
| Sandbox | Synthetic company/employee/payroll generators; isolation assert |
| Knowledge | Source discovery seeds; BC README listing intended topics |
| Docs | Architecture, ADRs, threat model, control matrices, status register |
| Tests | Unit/security/adversarial scaffolding under `backend/tests/` |

**Exit criteria (Phase A):** Service runs locally; non-synthetic and live-connector paths refused; DRAFT rules never produce authoritative legal math; missing evidence → abstain; docs do not overclaim compliance.

### Phase B — BC vertical slice (planned)

1. Confirm canonical URLs and access terms for BC employment-standards materials.
2. Ingest approved documents with versioning and content hashes.
3. Expert review of extracted sections and effective dates.
4. Author `ACTIVE` deterministic rules with citations (overtime, vacation, minimum wage, hours of work).
5. Golden evaluation cases reviewed against authoritative sources.
6. Wire hybrid retrieval + citation verification for those topics only.

### Phase C — Expansion (planned)

- Additional Canadian provinces/territories and selected US federal/state topics.
- Next.js BFF proxy routes and production-grade auth (OIDC/MFA as required).
- Temporal workflows for ingestion/review queues.
- LiteLLM gateway with policy-bound model routing.
- Presidio (or equivalent) PII detection on sandbox inputs/outputs.
- OPA/network policy enforcement beyond scaffolding Rego.
- Formal compliance evidence collection toward audit readiness (not certification itself).

## Work sequencing principles

1. **Evidence before answers** — no ACTIVE rule without reviewed source versions.
2. **Deterministic for calculations** — LLM narrative may explain; code owns numbers.
3. **Frontend preserved** — BFF integration is additive.
4. **Default deny** — egress, live connectors, and unauthenticated tenant spoofing stay closed.
5. **Honest status** — use `IMPLEMENTATION_STATUS.md` vocabulary only.

## Dependencies and risks

| Risk | Mitigation |
|------|------------|
| Invented legal parameters | Empty DRAFT params; abstention; eval gates before ACTIVE |
| Accidental production deploy | Explicit non-prod stance; Terraform not applied |
| Cross-tenant leakage | Tenant claims from verified auth only; sandbox isolation |
| Overclaiming compliance | Docs and API description forbid SOC 2 / GDPR assertions |
| Frontend regression | No rewrite of existing Next.js agents; optional proxy only |

## Definition of done (per feature)

Use statuses from [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md):  
`NOT_STARTED` → `IN_PROGRESS` → `IMPLEMENTED` → `TESTED` → `REVIEW_REQUIRED` → (or `BLOCKED`).
