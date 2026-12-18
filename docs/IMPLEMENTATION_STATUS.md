# Implementation Status

Statuses: `NOT_STARTED` | `IN_PROGRESS` | `IMPLEMENTED` | `TESTED` | `REVIEW_REQUIRED` | `BLOCKED`

| Feature | Status | Notes |
|---------|--------|-------|
| Repo audit | TESTED | Documented in architecture docs |
| FastAPI skeleton + OpenAPI | TESTED | `backend/app/main.py` |
| Health endpoints | TESTED | `/health/live`, `/health/ready` |
| Dev/JWT auth + tenant context | TESTED | OIDC/MFA NOT_STARTED |
| Input/output guardrails | TESTED | Presidio deferred |
| Jurisdiction registry (CA + US + DC) | TESTED | Rules not validated |
| Source discovery seeds | IMPLEMENTED | Not ingested/reviewed |
| Coverage registry API | TESTED | BC topics SOURCE_DISCOVERED |
| Synthetic scenario generate/get/delete | TESTED | In-memory; DB models ready |
| Deterministic regular-wage helper | TESTED | Not a legal rule |
| `RegulatoryInferenceEngine` DI pipeline | TESTED | privacy → jurisdiction → retrieval → rules → model → citations → output |
| Overtime ACTIVE rules | NOT_STARTED | DRAFT placeholder only |
| Hybrid retrieval (FTS + pgvector) | NOT_STARTED | Empty approved retriever in Phase A |
| Citation verification store | IN_PROGRESS | Validator wired; no published corpus yet |
| Ingestion worker | NOT_STARTED | Stub compose profile |
| Multi-agent specialists | NOT_STARTED | Orchestrator + stubs |
| Temporal workflows | NOT_STARTED | |
| LiteLLM gateway | NOT_STARTED | mock provider |
| Next.js BFF proxy | IMPLEMENTED | 503 until `REGULATORY_API_URL` |
| Docker Compose local stack | IMPLEMENTED | Not production |
| Alembic Phase A migration | IMPLEMENTED | Needs local Postgres to apply |
| Adversarial security tests | TESTED | Initial set |
| 300 golden evaluation cases | NOT_STARTED | |
| SOC 2 attestation | NOT_STARTED | Readiness docs only |
| Production backend deploy | BLOCKED | Explicitly out of scope for Phase A |

## Unvalidated jurisdictions / rules

All jurisdictions except BC discovery seeds: unvalidated.  
All deterministic legal rules: unvalidated (0 ACTIVE).

## Unresolved security issues

1. In-memory rate limits ineffective across instances
2. Pattern PII detection incomplete (false negatives expected)
3. RLS not applied on new Postgres tables yet
4. Audit buffer not durable/immutable
5. Next.js `/api/chat` and `/api/files` remain unauthenticated in existing product (pre-existing risk)
