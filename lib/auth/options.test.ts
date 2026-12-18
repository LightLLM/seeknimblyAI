import { listEnabledOAuthProviders, buildAuthProviders } from "@/lib/auth/options";

describe("OAuth provider env gating", () => {
  const orig = process.env;

  afterEach(() => {
    process.env = orig;
  });

  it("lists no OAuth when client IDs are unset", () => {
    process.env = { ...orig };
    delete process.env.GOOGLE_CLIENT_ID;
    delete process.env.GOOGLE_CLIENT_SECRET;
    delete process.env.AZURE_AD_CLIENT_ID;
    delete process.env.AZURE_AD_CLIENT_SECRET;
    delete process.env.AZURE_AD_TENANT_ID;
    delete process.env.GITHUB_ID;
    delete process.env.GITHUB_SECRET;
    expect(listEnabledOAuthProviders()).toEqual([]);
    expect(buildAuthProviders().length).toBe(1); // credentials only
  });

  it("enables Google and Microsoft when configured", () => {
    process.env = {
      ...orig,
      GOOGLE_CLIENT_ID: "g-id",
      GOOGLE_CLIENT_SECRET: "g-secret",
      AZURE_AD_CLIENT_ID: "a-id",
      AZURE_AD_CLIENT_SECRET: "a-secret",
      AZURE_AD_TENANT_ID: "common",
    };
    expect(listEnabledOAuthProviders()).toEqual(["google", "azure-ad"]);
    expect(buildAuthProviders().length).toBe(3);
  });
});
