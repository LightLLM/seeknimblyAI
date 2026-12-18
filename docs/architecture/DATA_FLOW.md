# Enterprise Data Flow

## Synthetic path (default)

1. User → Next.js BFF → Nimble API (sandbox environment).
2. Control plane verifies identity + agent manifest + deployment level `L0`/`L1`.
3. Policy engine evaluates tool/data requests (default-deny).
4. Regulatory plane retrieves **public** approved evidence only.
5. Model gateway receives minimized synthetic/hypothetical content.
6. Mock connectors simulate Slack/HRIS — no external network.
7. Audit + observability record minimized events.

## Production path (explicit authorization only)

1. Tenant admin completes deployment wizard gates through `L3+`.
2. Fresh production workload identity + connector grant provisioned.
3. Integration gateway exchanges short-lived execution grants (not raw tokens).
4. Agent proposes action → human approval when required → `execute_approved_write`.
5. Outcome verification / reconciliation; irreversible actions never blindly retried.

## Prohibited flows

- Sandbox → production credential reuse
- Customer HR data → shared regulatory index
- Agent → customer API (bypass gateway)
- Restricted credentials → model prompts
- Silent model/provider/region fallback against policy
