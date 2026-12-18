# Nimble Regulatory Intelligence Engine (Backend)

Synthetic educational sandbox for hypothetical HR regulatory scenarios across Canada and the United States.

**This is not** a production HRIS, payroll processor, employment decision engine, or autonomous legal advisor.

## Phase A status

- FastAPI modular monolith skeleton: **IMPLEMENTED**
- Auth (dev headers / JWT BFF claims): **IMPLEMENTED** (OIDC/MFA: NOT_STARTED)
- Synthetic scenario generation: **IMPLEMENTED**
- Input guardrails + live-connector refusal: **IMPLEMENTED**
- Deterministic calculation helpers: **IMPLEMENTED** (ACTIVE legal rules: NOT_STARTED — DRAFT placeholders only)
- Official source discovery registry: **IMPLEMENTED** (ingestion/review: NOT_STARTED)
- Hybrid retrieval / citation verification: **NOT_STARTED**
- Temporal / LiteLLM / Presidio / OPA: **STUBBED / deferred**

See `docs/IMPLEMENTATION_STATUS.md`.

## Local run

```bash
cd infrastructure/docker
docker compose up --build db
# in another shell
cd ../../backend
python3.12 -m venv .venv
source .venv/bin/activate
pip install -e ".[dev]"
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

Dev auth headers:

```bash
curl -s http://localhost:8000/health/live
curl -s -H 'X-Dev-User: u1' -H 'X-Dev-Tenant: t1' \
  -H 'Content-Type: application/json' \
  -d '{"question":"What is overtime in British Columbia for a hypothetical employee working 45 hours at $25 per hour?","is_synthetic":true}' \
  http://localhost:8000/api/v1/nimble/query
```

## Tests

```bash
cd backend
pip install -e ".[dev]"
pytest -q
```

## Integration with Next.js

Keep Next.js as the browser BFF (auth, billing, existing agents). Add authenticated proxy routes under `app/api/regulatory/**` that forward to this service. Do not call FastAPI directly from the browser in production.

## Compliance claims

This repository does **not** claim SOC 2 certification, GDPR compliance, or legal completeness. Control matrices document readiness work only.
