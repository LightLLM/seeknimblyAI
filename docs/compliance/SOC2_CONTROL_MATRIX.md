# SOC 2 Control Matrix (Readiness)

**Not an attestation.** Type I/II require an independent CPA.

Statuses: `CONTROL_DESIGNED` | `CONTROL_IMPLEMENTED` | `CONTROL_TESTED` | `OPERATING_EVIDENCE_AVAILABLE` | `INDEPENDENTLY_EXAMINED`

| control_id | theme | status | evidence |
|------------|-------|--------|----------|
| SEC-ACCESS | Logical access | CONTROL_IMPLEMENTED | Auth + tenant claims |
| SEC-POLICY | Authorization | CONTROL_IMPLEMENTED | Policy engine fail-closed |
| SEC-CHANGE | Change mgmt | CONTROL_IMPLEMENTED | PR + CI |
| SEC-VULN | Vulnerability | CONTROL_DESIGNED | Scanning TBD |
| SEC-VENDOR | Vendor mgmt | CONTROL_DESIGNED | Subprocessor register |
| SEC-IR | Incident | CONTROL_IMPLEMENTED | Kill switch + runbook |
| AVL-MON | Availability | CONTROL_DESIGNED | Health probes only |
| C-CONF | Confidentiality | CONTROL_IMPLEMENTED | Classification + deny |
| PI-CALC | Processing integrity | CONTROL_IMPLEMENTED | Deterministic rules |
| PRIV-MIN | Privacy | CONTROL_IMPLEMENTED | Minimization stubs |

Never fabricate audit evidence.
