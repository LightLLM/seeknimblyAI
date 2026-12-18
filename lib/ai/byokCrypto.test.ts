import { canEncryptByok, decryptSecret, encryptSecret, keyHint, sanitizeApiKey, sanitizeBaseUrl } from "@/lib/ai/byokCrypto";

describe("byokCrypto", () => {
  const orig = process.env;

  beforeEach(() => {
    process.env = { ...orig, NEXTAUTH_SECRET: "unit-test-secret-at-least-32-chars" };
    delete process.env.BYOK_ENCRYPTION_KEY;
  });

  afterEach(() => {
    process.env = orig;
  });

  it("encrypts and decrypts round-trip", () => {
    expect(canEncryptByok()).toBe(true);
    const cipher = encryptSecret("sk-test-secret-key-value");
    expect(cipher.startsWith("v1:")).toBe(true);
    expect(cipher).not.toContain("sk-test-secret");
    expect(decryptSecret(cipher)).toBe("sk-test-secret-key-value");
  });

  it("sanitizes keys and base URLs", () => {
    expect(sanitizeApiKey("  Bearer sk-abc\n")).toBe("sk-abc");
    expect(sanitizeBaseUrl("https://api.runpod.ai/v1/")).toBe("https://api.runpod.ai/v1");
    expect(() => sanitizeBaseUrl("ftp://bad")).toThrow(/http/i);
  });

  it("masks key hints", () => {
    expect(keyHint("sk-abcdefghij")).toBe("••••ghij");
  });
});
