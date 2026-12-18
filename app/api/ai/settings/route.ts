/**
 * GET/PUT/DELETE /api/ai/settings — per-user AI key mode (platform vs BYOK).
 * Never returns raw API keys.
 */
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAccessOnly } from "@/lib/requireAccess";
import {
  clearUserAiSettings,
  getUserAiSettingsPublic,
  upsertUserAiSettings,
} from "@/lib/ai/userAiSettings";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const PUT_SCHEMA = z.object({
  mode: z.enum(["platform", "byok"]),
  byok_provider: z.enum(["openai", "openrouter", "openai_compatible"]).optional().nullable(),
  api_key: z.string().max(512).optional().nullable(),
  base_url: z.string().max(500).optional().nullable(),
  custom_model: z.string().max(200).optional().nullable(),
  preferred_model_id: z.string().max(120).optional().nullable(),
  clear_api_key: z.boolean().optional(),
});

export async function GET(req: NextRequest) {
  const access = await requireAccessOnly(req);
  if (access instanceof NextResponse) return access;

  const settings = await getUserAiSettingsPublic(access.email);
  return NextResponse.json({
    ok: true,
    settings,
    options: {
      modes: [
        { id: "platform", label: "Use Seeknimbly models", description: "Platform keys; uses your credits" },
        {
          id: "byok",
          label: "Bring your own key",
          description: "Your OpenAI, OpenRouter, or self-hosted (Nebius / Nscale / RunPod / Lambda) endpoint",
        },
      ],
      providers: [
        { id: "openai", label: "OpenAI", needs_base_url: false },
        { id: "openrouter", label: "OpenRouter", needs_base_url: false },
        {
          id: "openai_compatible",
          label: "Self-hosted (OpenAI-compatible)",
          needs_base_url: true,
          hint: "Nebius, Nscale, RunPod, Lambda, vLLM, etc.",
        },
      ],
    },
  });
}

export async function PUT(req: NextRequest) {
  const access = await requireAccessOnly(req);
  if (access instanceof NextResponse) return access;

  let body: z.infer<typeof PUT_SCHEMA>;
  try {
    body = PUT_SCHEMA.parse(await req.json());
  } catch (e) {
    const message = e instanceof z.ZodError ? e.errors.map((x) => x.message).join("; ") : "Invalid body";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  try {
    const settings = await upsertUserAiSettings(access.email, body);
    return NextResponse.json({ ok: true, settings });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save settings";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  const access = await requireAccessOnly(req);
  if (access instanceof NextResponse) return access;

  const settings = await clearUserAiSettings(access.email);
  return NextResponse.json({ ok: true, settings });
}
