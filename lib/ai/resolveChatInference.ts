/**
 * Shared helper: auth + credits + model/client resolution for chat streams.
 */
import { NextRequest, NextResponse } from "next/server";
import { createClientForUserChat, type ChatClientBundle } from "@/lib/ai/chatClient";
import { resolveUserChatModel, type ResolvedUserChatModel } from "@/lib/ai/modelCatalog";
import { getUserAiCredentials, type UserAiCredentials } from "@/lib/ai/userAiSettings";
import { consumeCreditIfNeeded } from "@/lib/credits";
import { requireAccessOnly } from "@/lib/requireAccess";

export type ChatInferenceContext = {
  email: string;
  credits_remaining: number;
  creds: UserAiCredentials;
  resolved: ResolvedUserChatModel;
  bundle: ChatClientBundle;
};

/**
 * Authenticate the user, load BYOK vs platform mode, resolve model client.
 * Platform traffic burns a credit; BYOK does not (user pays their own provider).
 */
export async function requireChatInference(
  req: NextRequest,
  requestedModel?: string | null
): Promise<ChatInferenceContext | NextResponse> {
  const access = await requireAccessOnly(req);
  if (access instanceof NextResponse) return access;

  const creds = await getUserAiCredentials(access.email);
  const usingByok = creds.mode === "byok" && !!creds.apiKey && !!creds.provider;

  let credits_remaining = access.credits_remaining;
  if (!usingByok) {
    const result = await consumeCreditIfNeeded(access.email);
    if (!result.allowed) {
      return NextResponse.json(
        {
          error:
            result.reason === "exhausted"
              ? "Your free credits are used up. Add a payment method, or switch to Bring your own key."
              : "Start a free trial from the landing page to access the app.",
          credits_remaining: 0,
          requires_payment: result.reason === "exhausted",
        },
        { status: 402 }
      );
    }
    credits_remaining = result.credits_remaining;
  }

  const modelId =
    requestedModel ||
    (usingByok && creds.preferredModelId ? creds.preferredModelId : null) ||
    (usingByok && creds.provider === "openai_compatible" ? "custom-self-hosted" : null);

  const resolved = resolveUserChatModel(modelId, { creds });
  const bundle = createClientForUserChat(resolved.option, creds);

  if (!bundle || !resolved.available) {
    const byokHint =
      usingByok
        ? "Check your BYOK provider, base URL, and model name under AI settings."
        : resolved.option.openSource || resolved.option.id === "custom-self-hosted"
          ? "Open-source / self-hosted models need OPENROUTER_API_KEY, or switch to Bring your own key."
          : "OpenAI API key not configured. Set OPENAI_API_KEY, or switch to Bring your own key.";
    return NextResponse.json(
      {
        error: byokHint,
        model: resolved.option.id,
        mode: creds.mode,
      },
      { status: 500 }
    );
  }

  return {
    email: access.email,
    credits_remaining,
    creds,
    resolved,
    bundle,
  };
}
