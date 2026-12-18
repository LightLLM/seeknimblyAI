import { NextResponse } from "next/server";
import { listChatModelsForUser } from "@/lib/ai/modelCatalog";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Public catalog of chat models the user can pick.
 * Never returns API keys — only availability flags.
 */
export async function GET() {
  const models = listChatModelsForUser().map(
    ({ id, label, description, provider, license, openSource, available, reason }) => ({
      id,
      label,
      description,
      provider,
      license,
      openSource,
      available,
      reason: available ? undefined : reason,
    })
  );

  return NextResponse.json({
    ok: true,
    models,
    open_source_count: models.filter((m) => m.openSource).length,
    note: "Open-weights models require OPENROUTER_API_KEY. Proprietary OpenAI models require OPENAI_API_KEY.",
  });
}
