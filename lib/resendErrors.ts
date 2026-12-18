/** Map Resend API errors to safe, actionable user-facing messages. */

type ResendLikeError = {
  message?: string;
  name?: string;
  statusCode?: number;
} | null | undefined;

export function mapResendSendError(err: ResendLikeError): string {
  const msg = (err?.message ?? "").toLowerCase();

  if (
    msg.includes("domain is not verified") ||
    msg.includes("verify a domain") ||
    msg.includes("from address") ||
    msg.includes("not allowed to send")
  ) {
    return "Email sender is not configured for production yet (Resend domain / RESEND_FROM).";
  }

  if (
    msg.includes("you can only send testing emails to your own") ||
    msg.includes("only send testing emails") ||
    (msg.includes("validation_error") && msg.includes("testing"))
  ) {
    return "Verification email could not be sent with the current Resend test settings. A verified sending domain is required.";
  }

  if (msg.includes("invalid") && (msg.includes("`to`") || msg.includes("to address") || msg.includes("recipient"))) {
    return "That email address could not receive mail. Use a real corporate inbox.";
  }

  if (msg.includes("api key") || msg.includes("unauthorized") || err?.statusCode === 401) {
    return "Email service authentication failed. Please try again later.";
  }

  return "Something went wrong sending the email. Please try again.";
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
