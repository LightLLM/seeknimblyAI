/** Free / consumer email domains that cannot be used for corporate trial signup. */
const FREE_EMAIL_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "yahoo.com",
  "yahoo.ca",
  "yahoo.co.uk",
  "hotmail.com",
  "outlook.com",
  "live.com",
  "msn.com",
  "icloud.com",
  "me.com",
  "mac.com",
  "aol.com",
  "proton.me",
  "protonmail.com",
  "gmx.com",
  "gmx.net",
  "mail.com",
  "yandex.com",
  "yandex.ru",
  "zoho.com",
  "fastmail.com",
  "tutanota.com",
  "hey.com",
  "pm.me",
]);

/** Reserved / non-routable TLDs that cannot receive real mail. */
const UNDELIVERABLE_TLDS = new Set(["test", "invalid", "localhost", "example", "local"]);

/**
 * Returns true when the email looks like a corporate address (not a free inbox).
 */
export function isCorporateEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  const at = normalized.lastIndexOf("@");
  if (at <= 0 || at === normalized.length - 1) return false;
  const domain = normalized.slice(at + 1);
  if (!domain.includes(".") || domain.startsWith(".") || domain.endsWith(".")) return false;
  const tld = domain.split(".").pop() ?? "";
  if (UNDELIVERABLE_TLDS.has(tld)) return false;
  return !FREE_EMAIL_DOMAINS.has(domain);
}

export function corporateEmailErrorMessage(): string {
  return "Please use your corporate email address (personal inboxes like Gmail are not accepted).";
}
