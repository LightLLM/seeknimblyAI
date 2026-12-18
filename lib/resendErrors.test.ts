import { escapeHtml, mapResendSendError } from "@/lib/resendErrors";

describe("mapResendSendError", () => {
  it("maps unverified domain errors", () => {
    expect(
      mapResendSendError({ message: "The seeknimbly.ai domain is not verified." })
    ).toMatch(/RESEND_FROM|domain/i);
  });

  it("maps test-mode recipient restriction", () => {
    expect(
      mapResendSendError({
        message: "You can only send testing emails to your own email address.",
      })
    ).toMatch(/verified sending domain/i);
  });

  it("falls back to generic send failure", () => {
    expect(mapResendSendError({ message: "timeout" })).toMatch(/sending the email/i);
  });
});

describe("escapeHtml", () => {
  it("escapes markup", () => {
    expect(escapeHtml(`<script>alert("x")</script>`)).toBe(
      "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;"
    );
  });
});
