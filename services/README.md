# Services (logical planes)

MVP implements these as modules inside the FastAPI modular monolith (`backend/app/enterprise`, `backend/app/inference`, etc.). Root folders document extractable service boundaries for later isolation (separate processes/accounts).

| Service folder | Plane | Status |
|----------------|-------|--------|
| control-plane | Control | API in `enterprise.py` |
| policy-engine | Control | `packages/authorization` |
| sandbox-runtime | Sandbox | Existing sandbox + simulate |
| production-runtime | Production | Boundary only — **BLOCKED** without founder auth |
| regulatory-engine | Regulatory | Preserved `RegulatoryInferenceEngine` |
| integration-gateway | Gateway | Mock connectors only |
| audit-service | Trust | Hash-chained in-memory events |
| incident-service | Trust | Kill switch APIs |
