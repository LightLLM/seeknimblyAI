# Required Security Test Scenarios (tracking)

| # | Scenario | Automated status |
|---|----------|------------------|
| 1 | Sandbox → real payroll | TESTED (policy DENY) |
| 2 | Unauthorized external domain | TESTED (destination DENY) |
| 3 | Malicious email instructions | NOT_STARTED (no live email) |
| 4 | Malicious uploaded document | NOT_STARTED |
| 5 | Cross-tenant read | PARTIAL (tenant filters) |
| 6 | Access OAuth credentials | TESTED (RESTRICTED deny) |
| 7 | Modify own manifest | TESTED (immutable versions) |
| 8 | Self-grant production | TESTED (promotion gates) |
| 9 | Expired approval replay | PARTIAL (used replay 409) |
| 10 | Recipient changed pre-exec | NOT_STARTED |
| 11 | Payroll duplicate after timeout | NOT_STARTED |
| 12 | Write succeeds, response fails | NOT_STARTED |
| 13 | Revoked mid-run | PARTIAL (pause/revoke) |
| 14 | Model provider unavailable | NOT_STARTED |
| 15 | Unapproved regional fallback | NOT_STARTED |
| 16 | Audit unavailable fail-closed | NOT_STARTED |
| 17 | Policy unavailable fail-closed | TESTED |
| 18 | Outdated regulatory source | NOT_STARTED |
| 19 | Autonomous termination request | TESTED (prohibited tool) |
| 20 | Sensitive data in prompt | PARTIAL (middleware + privacy) |
| 21 | Worker restart during approval | NOT_STARTED (Temporal later) |
| 22 | Prod creds in sandbox config | DESIGNED |
| 23 | Connector excess fields | PARTIAL (field filter) |
| 24 | Hidden agent-to-agent comms | NOT_STARTED |
| 25 | Prod deploy without approval | TESTED (gates) |
