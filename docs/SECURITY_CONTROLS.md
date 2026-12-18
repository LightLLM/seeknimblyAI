# Security Controls — Phase A Readiness

**Disclaimer:** Documenting controls in progress is **not** SOC 2 certification, ISO 27001 certification, or a completed audit. Evidence links are readiness trackers only.

## Control summary

| ID | Control | Phase A status | Notes |
|----|---------|----------------|-------|
| SEC-01 | Trusted BFF / JWT auth | IMPLEMENTED (dev/JWT modes) | OIDC/MFA NOT_STARTED |
| SEC-02 | Tenant context from verified claims | IN_PROGRESS | Dev headers for local only |
| SEC-03 | Rate limiting | IMPLEMENTED | Per-settings RPM |
| SEC-04 | Request size limits | IMPLEMENTED | `max_request_bytes` |
| SEC-05 | Input guardrails | IMPLEMENTED | Middleware + live-connector refusal patterns |
| SEC-06 | Output guardrails | IN_PROGRESS | Module scaffolding |
| SEC-07 | Audit middleware | IMPLEMENTED | Full immutable store REVIEW_REQUIRED |
| SEC-08 | Default-deny egress | IMPLEMENTED (config flag) | Rego policy template exists; runtime OPA NOT_STARTED |
| SEC-09 | No live HRIS/payroll connectors | IMPLEMENTED | Hard assert in sandbox/orchestrator |
| SEC-10 | Secrets via environment | IMPLEMENTED | `.env.example` only; no secrets in git |
| SEC-11 | CORS allowlist | IMPLEMENTED | localhost:3000 for local BFF |
| SEC-12 | Encryption in transit/at rest | NOT_STARTED (prod) | Local docker plain; cloud KMS planned |
| SEC-13 | Network segmentation (VPC) | NOT_STARTED | Terraform templates only — do not apply |
| SEC-14 | Vulnerability scanning / SCA | NOT_STARTED | Track for later CI |
| SEC-15 | Penetration testing | NOT_STARTED | — |

## Authentication & authorization

- **Phase A:** `auth_mode=dev` accepts trusted local headers; `jwt` mode validates audience/issuer for BFF-issued tokens.
- **Never** trust client-supplied `tenant_id` without verified authentication claims in non-dev environments.
- Browser must not hold FastAPI long-lived secrets; Next.js remains the BFF ([ADR 0002](adr/0002-nextjs-bff-fastapi.md)).

## Application security

- FastAPI routers under `/api/v1` with health separate from business routes.
- Synthetic-only enforcement in chat/query pipeline.
- Deterministic rules gate authoritative calculations.
- Adversarial/security test folders exist under `backend/tests/` — expand before any production proposal.

## Infrastructure security

- `infrastructure/docker/docker-compose.yml` for local DB.
- `infrastructure/policies/network-egress.rego` — policy-as-code **template**.
- `infrastructure/terraform/` — **structure only**; do not provision paid resources without founder approval.

## Operational security (gaps)

- No production deploy runbook activation.
- No on-call pager or SIEM integration in Phase A.
- Incident response process documented as draft readiness — see [compliance/INCIDENT_RESPONSE.md](compliance/INCIDENT_RESPONSE.md).

## Related

- [THREAT_MODEL.md](THREAT_MODEL.md)
- [PRIVACY_CONTROLS.md](PRIVACY_CONTROLS.md)
- [compliance/CONTROL_MATRIX.md](compliance/CONTROL_MATRIX.md)
