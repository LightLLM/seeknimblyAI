# Deployment Runbook

## Environments

| Env | Purpose | Live customer systems |
|-----|---------|------------------------|
| Local Compose | Dev | Never |
| Sandbox | Synthetic L0–L1 | Never |
| Vendor test | L2 | Test tenants only |
| Production | L3–L6 | Explicit founder + tenant admin approval |

## Promotion gates (per capability)

Valid signed manifest → purpose assessment → regulatory review → eval report → security tests → DPIA if required → DPAs → connector perms → network policy → rollback plan → named owner → tenant admin auth → SoD for sensitive access.

Agents cannot initiate or complete their own promotion.

## Emergency

Use kill switch APIs. Revoke grants. Do not “roll back” irreversible external writes — reconcile.

## Cost

No paid infrastructure provisioning from this agent workflow without founder approval.
