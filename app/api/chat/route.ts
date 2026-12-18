import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { routeMessage } from "@/lib/agents/router";
import { requireAccessOnly } from "@/lib/requireAccess";
import {
  scanTextForProhibited,
  SYNTHETIC_ONLY_MESSAGE,
} from "@/lib/security/inputGuardrails";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BODY_SCHEMA = z.object({
  message: z.string().min(1, "Message is required").max(8000),
  history: z
    .array(z.object({ role: z.string(), content: z.string().max(8000) }))
    .max(20)
    .optional(),
});

export async function POST(req: NextRequest) {
  const access = await requireAccessOnly(req);
  if (access instanceof NextResponse) return access;

  let body: z.infer<typeof BODY_SCHEMA>;
  try {
    const raw = await req.json();
    body = BODY_SCHEMA.parse(raw);
  } catch (e) {
    const message = e instanceof z.ZodError ? e.errors.map((x) => x.message).join("; ") : "Invalid request body";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const historyText = (body.history ?? []).map((h) => h.content).join("\n");
  const hits = scanTextForProhibited(`${body.message}\n${historyText}`);
  if (hits.length > 0) {
    return NextResponse.json(
      {
        error: "prohibited_or_sensitive_input",
        reasons: hits,
        message: SYNTHETIC_ONLY_MESSAGE,
      },
      { status: 400 }
    );
  }

  const result = await routeMessage(body.message, body.history ?? []);
  return NextResponse.json({
    suggestedAgent: result.suggestedAgent,
    reason: result.reason,
    method: result.method,
  });
}
