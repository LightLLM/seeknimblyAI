/**
 * @jest-environment node
 */
import { getAccessState, upsertTrialAccount, consumeCreditIfNeeded, __resetMemoryAccountsForTests } from "@/lib/credits";
import { FREE_TRIAL_CREDITS } from "@/lib/credits-constants";

/**
 * Simulates the NextAuth signIn callback path for Google/Microsoft:
 * upsertTrialAccount on first OAuth login, then consume credits on backend use.
 */
describe("OAuth → credits → backend consumption", () => {
  beforeEach(() => {
    __resetMemoryAccountsForTests();
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  });

  it("grants free credits on first OAuth-style account upsert", async () => {
    const account = await upsertTrialAccount({
      email: "jordan.lee@acmecorp.com",
      first_name: "Jordan",
      last_name: "Lee",
    });
    expect(account.credits_remaining).toBe(FREE_TRIAL_CREDITS);

    const access = await getAccessState("jordan.lee@acmecorp.com");
    expect(access.canAccess).toBe(true);
    expect(access.reason).toBe("credits");
    expect(access.credits_remaining).toBe(1000);
  });

  it("consumes one credit per backend request until exhausted", async () => {
    await upsertTrialAccount({ email: "ops@acmecorp.com", credits: 3 });

    const first = await consumeCreditIfNeeded("ops@acmecorp.com");
    expect(first.allowed).toBe(true);
    expect(first.credits_remaining).toBe(2);

    const second = await consumeCreditIfNeeded("ops@acmecorp.com");
    expect(second.credits_remaining).toBe(1);

    const third = await consumeCreditIfNeeded("ops@acmecorp.com");
    expect(third.credits_remaining).toBe(0);

    const blocked = await consumeCreditIfNeeded("ops@acmecorp.com");
    expect(blocked.allowed).toBe(false);
    expect(blocked.reason).toBe("exhausted");
  });

  it("does not reset credits on repeat OAuth sign-in while credits remain", async () => {
    await upsertTrialAccount({ email: "repeat@acmecorp.com", credits: 1000 });
    await consumeCreditIfNeeded("repeat@acmecorp.com");
    const again = await upsertTrialAccount({
      email: "repeat@acmecorp.com",
      first_name: "Repeat",
    });
    expect(again.credits_remaining).toBe(999);
  });
});
