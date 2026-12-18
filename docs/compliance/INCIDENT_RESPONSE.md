# Incident Response (Draft)

1. Detect — monitoring alerts, user report, security test failure.
2. Contain — revoke keys, disable egress, take service offline if needed.
3. Eradicate — patch, rotate secrets, invalidate sessions.
4. Recover — restore from known-good backup; verify synthetic-only integrity.
5. Lessons — update threat model and tests.

**Severity classes:** SEV1 customer data exposure; SEV2 auth bypass; SEV3 availability; SEV4 suspicious but contained.

Do not claim 24/7 SOC coverage unless staffed.
