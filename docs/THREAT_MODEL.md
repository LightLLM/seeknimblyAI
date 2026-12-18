# Threat Model — Nimble Regulatory Sandbox

**Scope:** Synthetic HR regulatory intelligence sandbox (FastAPI + Next.js BFF).  
**Out of scope:** Production HRIS/payroll processing, government filing, banking.

## Assets

| Asset | Classification |
|-------|----------------|
| Account admin data (email hash, org membership) | Confidential |
| Synthetic scenarios | Internal / synthetic |
| Public regulatory corpus | Public (licensing constraints still apply) |
| Auth secrets / service credentials | Secret |
| Audit/security events | Confidential (minimized) |

## Adversaries

1. Anonymous internet attacker
2. Authenticated tenant user (curious / malicious)
3. Cross-tenant attacker
4. Prompt-injection via user text or ingested documents
5. Compromised model provider
6. Insider with elevated roles

## Key threats and mitigations

| Threat | Mitigation (Phase A status) |
|--------|-------------------------------|
| Broken access control / cross-tenant reads | Tenant from auth claims only; scenario store keyed by tenant — **IMPLEMENTED** (in-memory); RLS planned — **NOT_STARTED** |
| Prompt injection enabling live connectors | No connectors; deterministic refusal middleware — **IMPLEMENTED** |
| SSRF via URL fetch in inference | Inference egress default-deny; URL allowlist helpers — **IMPLEMENTED** (helpers); full ingest worker — **NOT_STARTED** |
| Fabricated legal citations | Abstain without stored evidence; no invented URLs — **IMPLEMENTED** |
| PII exfiltration to models | Pattern blocking; Presidio later — **PARTIAL** |
| Credential stuffing / auth abuse | Rate limits (in-process) — **PARTIAL**; MFA/OIDC — **NOT_STARTED** |
| Dependency / supply chain | Pin versions; CI pytest — **IN_PROGRESS** |
| DoS / cost exhaustion | Request size + rate limits; token budgets planned — **PARTIAL** |

## Explicit non-claims

- Not SOC 2 certified
- Not a guarantee of complete PII detection
- Logs are not append-only immutable storage in Phase A
