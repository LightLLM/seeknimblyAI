# Trust Boundaries

| Boundary | Inside | Outside | Controls |
|----------|--------|---------|----------|
| Browser ↔ BFF | Next.js session | Public internet | Auth, CSP, CORS |
| BFF ↔ Nimble API | Service JWT / mTLS (planned) | — | Tenant claims |
| Control ↔ Sandbox | Manifest L0–L1 | Production secrets | Env isolation |
| Control ↔ Production | Manifest L3–L6 | Sandbox data | Separate projects/DB/secrets |
| Agent ↔ Gateway | Tool invoke | Vendor APIs | OPA + grants |
| Gateway ↔ Vendor | Scoped OAuth | Agent memory | Credential broker |
| Regulatory index ↔ Tenants | Public corpus | Customer HR | Data class filter |
| Audit store ↔ Runtimes | Append API | Agents | Separate identity |

## Zero-trust posture

Authenticate every call. Authorize every tool. Default-deny egress and data classes. Verify manifests before each run. Revoke immediately via kill switch independent of agent runtime.
