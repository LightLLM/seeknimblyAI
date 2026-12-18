import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { listChatModelsForUser } from "@/lib/ai/modelCatalog";
import { getUserAiCredentials } from "@/lib/ai/userAiSettings";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Catalog of chat models the user can pick.
 * Never returns API keys — only availability flags.
 * When signed in with BYOK, availability reflects the user's key.
 */
export async function GET(req: NextRequest) {
  let creds = null;
  const secret = process.env.NEXTAUTH_SECRET;
  if (secret) {
    try {
      const token = await getToken({ req, secret });
      if (token?.email) {
        creds = await getUserAiCredentials((token.email as string).trim().toLowerCase());
      }
    } catch {
      creds = null;
    }
  }

  const models = listChatModelsForUser({ creds }).map(
    ({ id, label, description, provider, license, openSource, available, reason, billing }) => ({
      id,
      label,
      description,
      provider,
      license,
      openSource,
      available,
      billing,
      reason: available ? undefined : reason,
    })
  );

  return NextResponse.json({
    ok: true,
    models,
    mode: creds?.mode ?? "platform",
    open_source_count: models.filter((m) => m.openSource).length,
    note:
      "Use Seeknimbly models (platform keys) or Bring your own key (OpenAI / OpenRouter / self-hosted). See GET/PUT /api/ai/settings.",
  });
}
