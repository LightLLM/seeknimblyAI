import {
  __resetMemoryAccountsForTests,
  consumeCreditIfNeeded,
  getAccessState,
  upsertTrialAccount,
  FREE_TRIAL_CREDITS,
} from "./credits";

describe("credits (memory mode)", () => {
  beforeEach(() => {
    __resetMemoryAccountsForTests();
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    delete process.env.ADMIN_EMAIL;
    delete process.env.AUTH_EMAIL;
  });

  it("grants 1000 credits on trial account create", async () => {
    const account = await upsertTrialAccount({
      email: "hr@acme.com",
      company_name: "Acme",
      phone: "+1 555 0100",
    });
    expect(account.credits_remaining).toBe(FREE_TRIAL_CREDITS);
    const access = await getAccessState("hr@acme.com");
    expect(access.canAccess).toBe(true);
    expect(access.reason).toBe("credits");
  });

  it("consumes credits until exhausted", async () => {
    await upsertTrialAccount({ email: "ops@acme.com", credits: 2 });
    const first = await consumeCreditIfNeeded("ops@acme.com");
    expect(first.allowed).toBe(true);
    expect(first.credits_remaining).toBe(1);
    const second = await consumeCreditIfNeeded("ops@acme.com");
    expect(second.allowed).toBe(true);
    expect(second.credits_remaining).toBe(0);
    const third = await consumeCreditIfNeeded("ops@acme.com");
    expect(third.allowed).toBe(false);
    expect(third.reason).toBe("exhausted");
  });

  it("admin bypasses credit checks", async () => {
    process.env.AUTH_EMAIL = "admin@company.com";
    const result = await consumeCreditIfNeeded("admin@company.com");
    expect(result.allowed).toBe(true);
    expect(result.reason).toBe("admin");
  });
});
