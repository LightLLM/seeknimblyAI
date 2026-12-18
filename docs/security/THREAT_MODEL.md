# Enterprise Threat Model (V2)

Extends Phase A regulatory threat model with production-plane risks.

## High-priority threats

| ID | Threat | Mitigation status |
|----|--------|-------------------|
| T1 | Sandbox agent reaches live payroll | Default-deny connectors; L0 cannot call production — **IMPLEMENTED** (policy) |
| T2 | Unauthorized egress / DNS rebinding | Gateway-only egress; telemetry stubs — **IN_PROGRESS** |
| T3 | Prompt injection via email/docs | Treat external content untrusted; mock connectors only — **PARTIAL** |
| T4 | Cross-tenant access | Tenant from claims; isolation tests — **IN_PROGRESS** |
| T5 | Agent self-privilege escalation | Immutable signed manifests; deny self-modify — **IMPLEMENTED** (schema/policy) |
| T6 | Approval replay / argument swap | Single-use approval + arg hash — **IMPLEMENTED** (stub service) |
| T7 | Credential leakage to model | Broker + denied RESTRICTED class — **DESIGNED/PARTIAL** |
| T8 | Policy service down → open | Fail closed for protected ops — **IMPLEMENTED** |
| T9 | Shadow autonomy without review | No L6 without gates; no unrestricted mode — **DOCUMENTED** |

## Explicit non-claims

Not absolute security. Residual risk accepted only via founder/customer sign-off.
