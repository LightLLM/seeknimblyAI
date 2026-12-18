# SOC 2 Readiness Control Matrix

**Not an attestation.** Tracks engineering readiness against Trust Services Criteria themes.

| control_id | description | owner | implementation_status | evidence_location | review_frequency | last_reviewed_at | exceptions | remediation_status |
|------------|-------------|-------|------------------------|-------------------|------------------|------------------|------------|---------------------|
| SEC-01 | AuthN required for regulatory APIs | Platform | IMPLEMENTED | backend/app/security/authentication.py | quarterly | 2026-12-18 | Dev header mode local only | open |
| SEC-02 | Tenant isolation | Platform | IN_PROGRESS | scenarios API + models | quarterly | 2026-12-18 | RLS not yet applied | open |
| SEC-03 | Default-deny egress (inference) | Security | IN_PROGRESS | network_policy.py, compose | quarterly | 2026-12-18 | Not enforced in k8s yet | open |
| SEC-04 | No live HRIS connectors | Platform | IMPLEMENTED | sandbox/isolation.py | quarterly | 2026-12-18 | — | closed |
| SEC-05 | Input PII blocking | Privacy | IN_PROGRESS | input_guardrails.py | quarterly | 2026-12-18 | Pattern-only | open |
| AVL-01 | Health probes | Platform | IMPLEMENTED | api/v1/health.py | quarterly | 2026-12-18 | — | closed |
| PI-01 | Deterministic calculations | Regulatory | IN_PROGRESS | rules/engine.py | per release | 2026-12-18 | No ACTIVE rules | open |
| PRIV-01 | Synthetic-only sandbox | Privacy | IMPLEMENTED | schemas + guardrails | quarterly | 2026-12-18 | — | closed |
| CM-01 | Change via PR + CI | Platform | IN_PROGRESS | .github/workflows/backend-ci.yml | quarterly | 2026-12-18 | Frontend CI legacy | open |
