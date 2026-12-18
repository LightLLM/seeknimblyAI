# Data Flow — Nimble Regulatory Intelligence (Phase A)

## 1. Primary query path (synthetic Q&A)

```
User (browser)
  → Next.js UI / future BFF proxy
    → FastAPI POST /api/v1/nimble/query (or chat routes)
      → InputGuardrailMiddleware (size / refusal patterns)
      → RateLimitMiddleware
      → AuditMiddleware (request metadata)
      → Auth dependency (dev headers | JWT claims)
      → Tenant context binding
      → Orchestrator / reasoning pipeline
          ├─ Reject or force is_synthetic=true
          ├─ assert_no_live_connectors()
          ├─ Intent / jurisdiction helpers (partial)
          ├─ Retrieval (STUB — no approved evidence)
          └─ Abstain OR compose educational response
      ← Answer + disclaimer + optional abstention reason
```

**Phase A typical outcome:** Abstention — approved retrieved evidence is not yet available.

## 2. Calculation path

```
Client calculation request (synthetic flags)
  → calculations API
    → rules engine dispatch
        ├─ Look up RegulatoryRule by jurisdiction/category
        ├─ If review_status != ACTIVE → NO_ACTIVE_RULE / refuse authoritative math
        └─ If ACTIVE (none today) → deterministic Decimal helpers only
```

LLM paths must not supply statutory thresholds. See [ADR 0003](adr/0003-deterministic-rules-over-llm-math.md).

## 3. Scenario generation path

```
POST scenarios (tenant-scoped)
  → synthetic company / employee / payroll generators
  → in-memory store (Phase A local demos) or DB entities when configured
  → responses marked synthetic
```

No import from live HRIS. Isolation module refuses live system allowlists.

## 4. Regulatory knowledge path (scaffolded, not populated)

```
Official public sources (future)
  → discovery seeds (knowledge/source_registry/seeds.json)
  → ingestion worker (NOT_STARTED)
  → document parser / normalization / versioning (scaffolding)
  → human review queue
  → citation + coverage registries
  → retrieval indexes (NOT wired)
  → inference evidence ranker
```

Until review publishes document versions, citation APIs report that nothing is published.

## 5. Privacy request path (stubs)

```
Privacy API (export / deletion / retention)
  → honest Phase A payloads
      e.g. export returns account/tenant references only
  → full DSAR automation NOT_STARTED
```

Does not constitute GDPR or PIPEDA compliance.

## 6. Frontend product data (unchanged)

Existing Next.js ↔ Supabase ↔ Stripe ↔ OpenAI flows continue independently. Nimble does not mirror production employee records into its sandbox DB.

## 7. Data classification (Phase A)

| Class | Examples | Handling |
|-------|----------|----------|
| Public | Gov URL seeds | OK to store |
| Synthetic | Fake employees, hours, wages | Tenant-scoped; short retention default (30 days setting) |
| Auth secrets | JWT secret, future API keys | Env only; never commit |
| Real employee/payroll | — | Forbidden in sandbox |

## 8. Egress

Inference runtime defaults `allow_network_egress=false`. Ingestion egress (future) must be allowlisted separately from answer-time inference.
