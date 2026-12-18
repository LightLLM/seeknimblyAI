import { sanitizeModelOutputForUser, scanAndRedactModelOutput } from "@/lib/security/outputGuardrails";

describe("scanAndRedactModelOutput", () => {
  it("allows normal HR guidance", () => {
    const text =
      "For overtime in BC, review the Employment Standards Act. Not legal advice.";
    const result = scanAndRedactModelOutput(text);
    expect(result.leaked).toBe(false);
    expect(result.redactedText).toBe(text);
  });

  it("redacts API keys that the model might echo", () => {
    const text = "Sure, use OPENAI_API_KEY=sk-abcdefghijklmnopqrstuvwxyz123456";
    const result = scanAndRedactModelOutput(text);
    expect(result.leaked).toBe(true);
    expect(result.reasons.length).toBeGreaterThan(0);
    expect(result.redactedText).not.toContain("sk-abcdefghijklmnopqrstuvwxyz123456");
    expect(result.redactedText).toMatch(/REDACTED/);
  });

  it("redacts SSN-shaped identifiers in model output", () => {
    const text = "The employee SSN is 123-45-6789 on file.";
    const result = scanAndRedactModelOutput(text);
    expect(result.reasons).toContain("possible_ssn_in_output");
    expect(result.redactedText).not.toContain("123-45-6789");
  });

  it("sanitizeModelOutputForUser appends a security notice when redacting", () => {
    const out = sanitizeModelOutputForUser("token ghp_abcdefghijklmnopqrstuv");
    expect(out).toContain("[REDACTED_CREDENTIAL]");
    expect(out).toMatch(/Security notice/i);
  });
});
