import { isCorporateEmail } from "./corporateEmail";

describe("isCorporateEmail", () => {
  it("accepts corporate domains", () => {
    expect(isCorporateEmail("hr@acme.com")).toBe(true);
    expect(isCorporateEmail("Founder@Seeknimbly.ai")).toBe(true);
    expect(isCorporateEmail("ops@company.co.uk")).toBe(true);
  });

  it("rejects free / consumer inboxes", () => {
    expect(isCorporateEmail("person@gmail.com")).toBe(false);
    expect(isCorporateEmail("person@yahoo.com")).toBe(false);
    expect(isCorporateEmail("person@outlook.com")).toBe(false);
    expect(isCorporateEmail("person@icloud.com")).toBe(false);
    expect(isCorporateEmail("person@proton.me")).toBe(false);
  });

  it("rejects reserved undeliverable TLDs", () => {
    expect(isCorporateEmail("jordan.lee@acmecorp.test")).toBe(false);
    expect(isCorporateEmail("ops@company.invalid")).toBe(false);
  });

  it("rejects malformed emails", () => {
    expect(isCorporateEmail("")).toBe(false);
    expect(isCorporateEmail("not-an-email")).toBe(false);
    expect(isCorporateEmail("@nodomain.com")).toBe(false);
  });
});
