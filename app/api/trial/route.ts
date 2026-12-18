import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { corporateEmailErrorMessage, isCorporateEmail } from "@/lib/corporateEmail";
import { FREE_TRIAL_CREDITS } from "@/lib/credits";
import { insertTrialSignup, isLocalTrialMode } from "@/lib/trialStore";
import { escapeHtml, mapResendSendError } from "@/lib/resendErrors";
import { Resend } from "resend";
import crypto from "crypto";

const BODY_SCHEMA = z.object({
  email: z.string().email("Invalid email address"),
  first_name: z.string().min(1, "First name is required").max(100),
  last_name: z.string().min(1, "Last name is required").max(100),
  company_name: z.string().min(1, "Organization name is required").max(200),
  phone: z
    .string()
    .min(7, "Phone number is required")
    .max(40, "Phone number is too long")
    .regex(/^[+\d][\d\s().-]{6,}$/, "Enter a valid phone number"),
});

function resendFromAddress(): string {
  const raw = (process.env.RESEND_FROM ?? "Seeknimbly AI <onboarding@resend.dev>").trim();
  // Allow either "email@domain" or "Name <email@domain>"
  return raw;
}

export async function POST(req: NextRequest) {
  let body: z.infer<typeof BODY_SCHEMA>;
  try {
    const raw = await req.json();
    body = BODY_SCHEMA.parse(raw);
  } catch (e) {
    const message = e instanceof z.ZodError ? e.errors.map((x) => x.message).join("; ") : "Invalid request";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const email = body.email.trim().toLowerCase();
  if (!isCorporateEmail(email)) {
    return NextResponse.json({ error: corporateEmailErrorMessage() }, { status: 400 });
  }

  const resendKey = process.env.RESEND_API_KEY;
  const from = resendFromAddress();
  const baseUrl = process.env.NEXTAUTH_URL ?? process.env.SITE_URL ?? "http://localhost:3000";
  const localMode = isLocalTrialMode();

  if (!resendKey && !localMode) {
    return NextResponse.json(
      { error: "Server configuration error: email not configured." },
      { status: 500 }
    );
  }

  const token = crypto.randomBytes(32).toString("hex");
  const tokenExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const firstName = body.first_name.trim();
  const lastName = body.last_name.trim();
  const companyName = body.company_name.trim();
  const phone = body.phone.trim();
  const magicLink = `${baseUrl.replace(/\/$/, "")}/auth/verify?token=${token}`;

  try {
    await insertTrialSignup({
      email,
      first_name: firstName,
      last_name: lastName,
      company_name: companyName,
      phone,
      token,
      token_expires_at: tokenExpiresAt.toISOString(),
    });

    if (resendKey) {
      const resend = new Resend(resendKey);
      const safeFirst = escapeHtml(firstName);
      const safeLast = escapeHtml(lastName);
      const safeCompany = escapeHtml(companyName);
      const safePhone = escapeHtml(phone);
      const { data, error: sendError } = await resend.emails.send({
        from,
        to: email,
        subject: "Verify your Seeknimbly AI corporate email",
        html: `
          <p>Hi ${safeFirst},</p>
          <p>Confirm your corporate email to unlock <strong>${FREE_TRIAL_CREDITS.toLocaleString()} free credits</strong> and start testing Seeknimbly AI.</p>
          <p><strong>Name:</strong> ${safeFirst} ${safeLast}<br/><strong>Organization:</strong> ${safeCompany}<br/><strong>Phone:</strong> ${safePhone}</p>
          <p><a href="${magicLink}" style="color: #0056B3; font-weight: 600;">Verify email &amp; start testing →</a></p>
          <p style="color:#666;font-size:13px;">Or paste this link: ${magicLink}</p>
          <p>This link expires in 24 hours and can only be used once. No credit card required until your free credits are used.</p>
          <p>If you didn’t request this, you can ignore this email.</p>
          <p>— Seeknimbly AI</p>
        `,
      });

      if (sendError) {
        const statusCode =
          typeof sendError === "object" && sendError && "statusCode" in sendError
            ? (sendError as { statusCode?: number }).statusCode
            : undefined;
        console.error("[api/trial] Resend send failed", {
          name: sendError.name,
          message: sendError.message,
          statusCode,
          from,
          toDomain: email.split("@")[1],
          id: data?.id,
        });
        return NextResponse.json({ error: mapResendSendError(sendError) }, { status: 500 });
      }
    }
  } catch (err) {
    console.error("[api/trial] unexpected failure", err);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }

  if (localMode && !resendKey) {
    return NextResponse.json({
      ok: true,
      credits: FREE_TRIAL_CREDITS,
      local_mode: true,
      magic_link: magicLink,
      message: "Local trial mode: open the magic link to verify your email and unlock the backend.",
    });
  }

  return NextResponse.json({ ok: true, credits: FREE_TRIAL_CREDITS });
}
