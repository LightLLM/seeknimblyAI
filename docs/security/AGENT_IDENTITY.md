# Agent Identity & Digital Passport

Every executable agent version has a signed `AgentManifest` (`packages/agent_manifest`).

## Verification before every run

1. Load immutable manifest version by `(agent_id, agent_version)`.
2. Verify signature and artifact digest.
3. Check `revocation_status`, `expires_at`, environment, deployment_level.
4. Bind workload identity ≠ agent self-issued credentials.
5. Enforce `allowed_tools` / `denied_tools` / data classes / destinations / budgets.

## Forbidden agent capabilities

- Modify own permissions or manifest
- Issue credentials
- Change deployment level
- Self-approve
- Create unrestricted child agents
- Disable monitoring / alter audit / change network policy

Child agents inherit **equal or narrower** permissions; delegation depth and shared budgets are enforced.
