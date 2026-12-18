# Incident Response — Enterprise

## Severity

- **SEV1** — Cross-tenant leak, credential exposure, unauthorized production write
- **SEV2** — Policy bypass attempt, unauthorized egress blocked
- **SEV3** — Availability degradation
- **SEV4** — Suspicious but contained

## Immediate containment (kill switch)

Independent of agent runtime:

- Pause agent / capability / connector / tenant
- Disable production writes
- Revoke execution grants + service identity
- Disable model provider
- Isolate worker pool

APIs: `POST /api/v1/agents/{id}/pause`, deployment revoke, incident service.

## Process

Detect → Contain → Eradicate → Recover → Lessons. Do not claim 24/7 SOC unless staffed.
