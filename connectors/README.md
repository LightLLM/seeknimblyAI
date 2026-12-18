# Connectors

- `mock/` — enabled for synthetic sandbox only.
- Vendor folders (`slack`, `bamboohr`, `dayforce`, …) are reserved. **Live OAuth and production APIs are BLOCKED** until explicit founder authorization.

Agents never receive raw OAuth tokens; the integration gateway issues short-lived execution grants.
