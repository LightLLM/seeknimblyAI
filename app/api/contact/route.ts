import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { Resend } from "resend";
import { check, record, rateLimitKey } from "@/lib/rateLimit";
import { escapeHtml, mapResendSendError } from "@/lib/resendErrors";
import { isLocalEmailMode } from "@/lib/localMode";
import { storeContactLocally } from "@/lib/contactStore";

const CONTACT_TO = "hello@seeknimbly.ai";

const BODY_SCHEMA = z.object({
  name: z.string().min(1, "Name is required").max(120),
  email: z.string().email("Invalid email address").max(254),
  company: z.string().max(200).optional(),
  message: z.string().min(10, "Message must be at least 10 characters").max(4000),
});

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return "unknown";
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const key = rateLimitKey(ip, "contact");
  if (!check(key)) {
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      { status: 429 }
    );
  }

  let body: z.infer<typeof BODY_SCHEMA>;
  try {
    const raw = await req.json();
    body = BODY_SCHEMA.parse(raw);
  } catch (e) {
    const message =
      e instanceof z.ZodError ? e.errors.map((x) => x.message).join("; ") : "Invalid request";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const name = body.name.trim();
  const email = body.email.trim().toLowerCase();
  const company = (body.company ?? "").trim();
  const message = body.message.trim();

  const resendKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM ?? "onboarding@resend.dev";
  const localMode = isLocalEmailMode();

  if (!resendKey && !localMode) {
    return NextResponse.json(
      { error: "Server configuration error: email not configured." },
      { status: 500 }
    );
  }

  record(key);

  if (resendKey) {
    try {
      const resend = new Resend(resendKey);
      const { error: sendError } = await resend.emails.send({
        from,
        to: CONTACT_TO,
        replyTo: email,
        subject: `Website contact from ${name}${company ? ` (${company})` : ""}`,
        html: `
          <p><strong>Name:</strong> ${escapeHtml(name)}</p>
          <p><strong>Email:</strong> ${escapeHtml(email)}</p>
          ${company ? `<p><strong>Company:</strong> ${escapeHtml(company)}</p>` : ""}
          <p><strong>Message:</strong></p>
          <p style="white-space:pre-wrap;">${escapeHtml(message)}</p>
        `,
        text: [
          `Name: ${name}`,
          `Email: ${email}`,
          company ? `Company: ${company}` : null,
          "",
          message,
        ]
          .filter(Boolean)
          .join("\n"),
      });

      if (sendError) {
        console.error("[api/contact] Resend send failed", {
          name: sendError.name,
          message: sendError.message,
        });
        return NextResponse.json({ error: mapResendSendError(sendError) }, { status: 500 });
      }
    } catch {
      return NextResponse.json(
        { error: "Something went wrong. Please try again." },
        { status: 500 }
      );
    }
  } else {
    // Local / agent mode: accept and store without Resend (ALLOW_LOCAL_TRIAL=1).
    storeContactLocally({ name, email, company, message });
  }

  return NextResponse.json({
    ok: true,
    local_mode: !resendKey && localMode,
    message: !resendKey && localMode
      ? "Local mode: message accepted (email not sent)."
      : "Thanks — we received your message and will reply soon.",
  });
}
