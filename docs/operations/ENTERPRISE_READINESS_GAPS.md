# Enterprise Readiness Gaps (Honest Assessment)

**Date:** 2026-12-18 (America/Vancouver)  
**Claim level:** Engineering readiness only. **Not** SOC 2 certified, **not** GDPR compliant by attestation, **not** EU AI Act conformant, **not** Deloitte/a16z “production enterprise” until gaps below are closed and independently reviewed.

## What is solid enough for synthetic pilot (L0–L1)

- Signed agent manifests (HMAC; not KMS yet)
- Default-deny policy + fail-closed when policy unhealthy
- Tenant isolation on agent/manifest/audit/run APIs
- Approval binding (arg hash, recipient, target) + single-use + expiry
- Production writes globally disabled by default
- EU AI Act intended-purpose gate blocks L3+ without legal sign-off
- GDPR ROPA draft endpoint (uncertified)
- Regulatory engine abstains without approved evidence
- Mock connectors only; no live HRIS/payroll
- **Multi-step external consent (3 confirmations + typed phrase `I AUTHORIZE EXTERNAL ACCESS`)** for MCP / external AI agents / HRIS / payroll, with audited events; live OAuth still founder-blocked after grant
- Jailbreak / prompt-injection / credential heuristics on API inputs (imperfect; not “unbreakable”)
- Auth required on previously open Next routes (`/api/chat`, `/api/hr`, `/api/files`)
- Baseline security headers (CSP frame-ancestors deny, nosniff, no-store on API)

## Honest limit

Hardening reduces accidental leak and casual abuse. It does **not** make the product immune to determined attackers, jailbreaks, or supply-chain compromise. Absolute “cannot be jailbroken” claims are false.

## Gaps to reach corporate / regulated production grade

### Identity & access (P0)
1. Replace NextAuth shared credentials with managed OIDC + MFA.
2. Replace HMAC manifest signing with KMS/HSM + key rotation.
3. Enforce PostgreSQL RLS across all tenant tables; remove in-memory stores.
4. Distributed authZ (OPA/Cedar) with signed policy bundles — not in-process only.

### Network & runtime (P0)
5. Real default-deny egress at network layer (not just app checks).
6. Isolated workers (gVisor/Kata/microVM) with no Docker socket.
7. Separate cloud projects for sandbox vs production; separate secrets.

### Connectors & secrets (P0)
8. Credential broker + OAuth PKCE; agents never see tokens (stub + multi-step consent only today).
9. Vendor test integrations (Slack/Teams) behind founder approval — not built live.
10. Field-level allowlists per customer tenant configuration UI.
10a. Durable consent store (replace in-memory ExternalConsentBroker) + UI that forces three approvals before any connect button succeeds.

### Privacy / GDPR (P0 for EU customers)
11. Counsel-approved lawful basis per activity; current ROPA is a draft.
12. Verified subprocessors, DPAs, transfer mechanisms, residency options.
13. Automated deletion across DB, backups, caches, vector stores.
14. DPIA before any personal-data production processing.

### EU AI Act (P0 for EU employment context)
15. Formal intended-purpose classification with legal review per capability.
16. Do not enable hiring/termination/ranking/compensation automation.
17. Technical file, quality management, post-market monitoring — incomplete.
18. Human oversight UX with step-up auth for sensitive approvals.

### Assurance / SOC 2 (P1)
19. Independent CPA examination; evidence is not attestation.
20. Vuln scanning, SBOM, secret scanning, access reviews automation.
21. Backup restore drills, DR, 99.9% SLO measurement in prod.

### Product / reliability (P1)
22. Temporal (or equivalent) durable workflows for approvals/retries.
23. Independently reviewed regulatory golden set (300+ cases) — not started.
24. Mission Control frontend (APIs only today).
25. Production email (Resend) misconfigured on live landing — signup 500.

### Explicit non-goals until authorized
- Live customer HRIS/payroll writes
- Autonomous employment decisions
- Claiming “compliant” marketing language
