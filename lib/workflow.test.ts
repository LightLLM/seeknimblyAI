/**
 * End-to-end style unit test for free credits → exhaustion → paywall gate.
 * Uses in-memory stores (no Supabase / Resend).
 */
import {
  __resetMemoryAccountsForTests,
  consumeCreditIfNeeded,
  getAccessState,
  upsertTrialAccount,
  FREE_TRIAL_CREDITS,
} from "./credits";
import { __resetMemoryTrialsForTests, consumeTrialToken, insertTrialSignup } from "./trialStore";

describe("corporate trial → credits → paywall workflow", () => {
  beforeEach(() => {
    __resetMemoryAccountsForTests();
    __resetMemoryTrialsForTests();
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    delete process.env.ADMIN_EMAIL;
    delete process.env.AUTH_EMAIL;
  });

  it("grants 1000 credits after magic-link verification and blocks after exhaustion", async () => {
    const token = "test-token-abc123";
    await insertTrialSignup({
      email: "ops@acmecorp.com",
      first_name: "Sam",
      last_name: "Ops",
      company_name: "Acme",
      phone: "+15550100",
      token,
      token_expires_at: new Date(Date.now() + 60_000).toISOString(),
    });

    const signup = await consumeTrialToken(token);
    expect(signup?.email).toBe("ops@acmecorp.com");

    await upsertTrialAccount({
      email: signup!.email,
      first_name: signup!.first_name,
      last_name: signup!.last_name,
      company_name: signup!.company_name,
      phone: signup!.phone,
    });

    const access = await getAccessState("ops@acmecorp.com");
    expect(access.canAccess).toBe(true);
    expect(access.reason).toBe("credits");
    expect(access.credits_remaining).toBe(FREE_TRIAL_CREDITS);

    // Simulate AI agent usage: each request consumes 1 credit.
    for (let i = 0; i < FREE_TRIAL_CREDITS; i++) {
      const used = await consumeCreditIfNeeded("ops@acmecorp.com");
      expect(used.allowed).toBe(true);
    }

    const blocked = await consumeCreditIfNeeded("ops@acmecorp.com");
    expect(blocked.allowed).toBe(false);
    expect(blocked.reason).toBe("exhausted");
    expect(blocked.credits_remaining).toBe(0);

    const after = await getAccessState("ops@acmecorp.com");
    expect(after.canAccess).toBe(false);
    expect(after.reason).toBe("exhausted");
  });

  it("allows idempotent magic-link consume within expiry (Strict Mode safe)", async () => {
    const token = "one-time-token";
    await insertTrialSignup({
      email: "hr@acmecorp.com",
      first_name: "Taylor",
      last_name: "HR",
      company_name: "Acme",
      phone: "+15550101",
      token,
      token_expires_at: new Date(Date.now() + 60_000).toISOString(),
    });
    const first = await consumeTrialToken(token);
    const second = await consumeTrialToken(token);
    expect(first?.email).toBe("hr@acmecorp.com");
    expect(second?.email).toBe("hr@acmecorp.com");
    expect(first?.used_at).toBeTruthy();
    expect(second?.used_at).toBeTruthy();
  });
});
