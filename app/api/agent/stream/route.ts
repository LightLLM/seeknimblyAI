import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { z } from "zod";
import { getOpenAIApiKey } from "@/lib/openai";
import { CHAT_DEFAULT_MODEL, resolveChatModel } from "@/lib/ai/chatModel";
import { check, record, rateLimitKey } from "@/lib/rateLimit";
import { getAgentSystemPrompt, type AgentParams } from "@/lib/agent-prompts";
import { AGENT_TOOLS, executeTool, toolRequiresApproval } from "@/lib/agent-tools";
import { requireAccessOrCredit } from "@/lib/requireAccess";
import {
  scanTextForProhibited,
  userMessageForProhibitedHits,
} from "@/lib/security/inputGuardrails";
import { sanitizeModelOutputForUser } from "@/lib/security/outputGuardrails";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

const HISTORY_ITEM = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().max(8000),
});

const PARAMS_SCHEMA = z.object({
  job_title: z.string().max(200).optional(),
  location: z.string().max(200).optional(),
  experience_level: z.string().max(100).optional(),
  max_candidates: z.number().min(1).max(50).optional(),
  jurisdiction: z.enum(["NA", "CA", "US"]).optional(),
});

const BODY_SCHEMA = z.object({
  message: z.string().min(1, "Message is required").max(8000),
  history: z.array(HISTORY_ITEM).max(20).optional(),
  params: PARAMS_SCHEMA.optional(),
});

type Body = z.infer<typeof BODY_SCHEMA>;

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return "unknown";
}

type PendingCall = { id: string; name: string; args: Record<string, unknown> };

type StreamEvent =
  | { type: "step"; id: string; label: string; status: "active" | "done" }
  | { type: "text"; delta: string }
  | { type: "done"; text: string }
  | { type: "error"; error: string }
  | { type: "pending_tool_calls"; calls: PendingCall[]; continuation: string };

function streamLine(ev: StreamEvent): string {
  return JSON.stringify(ev) + "\n";
}

type ChatMessage = OpenAI.Chat.Completions.ChatCompletionMessageParam;

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const key = rateLimitKey(ip, "agent");

  if (!check(key)) {
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      { status: 429 }
    );
  }

  let body: Body;
  try {
    const raw = await req.json();
    if (Array.isArray(raw.history)) {
      raw.history = raw.history.map((h: { role?: string; content?: string }) => ({
        role: h.role,
        content: typeof h.content === "string" ? h.content.slice(0, 8000) : "",
      }));
    }
    body = BODY_SCHEMA.parse(raw);
  } catch (e) {
    const message = e instanceof z.ZodError ? e.errors.map((x) => x.message).join("; ") : "Invalid request body";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const access = await requireAccessOrCredit(req);
  if (access instanceof NextResponse) return access;

  const historyText = (body.history ?? []).map((h) => h.content).join("\n");
  const hits = scanTextForProhibited(`${body.message}\n${historyText}`);
  if (hits.length > 0) {
    const message = userMessageForProhibitedHits(hits);
    return NextResponse.json(
      {
        error: message,
        code: "prohibited_or_sensitive_input",
        reasons: hits,
        message,
      },
      { status: 400 }
    );
  }

  const apiKey = getOpenAIApiKey();
  const model = resolveChatModel().model || CHAT_DEFAULT_MODEL;

  if (!apiKey) {
    return NextResponse.json(
      { error: "Server configuration error: OpenAI API key not configured." },
      { status: 500 }
    );
  }

  record(key);

  const params: AgentParams = body.params ?? {};
  const systemPrompt = getAgentSystemPrompt(params);
  const openai = new OpenAI({ apiKey });

  const encoder = new TextEncoder();
  const messages: ChatMessage[] = [
    { role: "system", content: systemPrompt },
    ...(body.history ?? []).map((m) => ({ role: m.role, content: m.content }) as ChatMessage),
    { role: "user", content: body.message },
  ];

  const stream = new ReadableStream({
    async start(controller) {
      let sentFinal = false;
      const sendDone = (text: string) => {
        if (sentFinal) return;
        sentFinal = true;
        const safe = sanitizeModelOutputForUser(text.trim() || "Done.");
        controller.enqueue(encoder.encode(streamLine({ type: "done", text: safe })));
      };
      const sendError = (error: string) => {
        if (sentFinal) return;
        sentFinal = true;
        controller.enqueue(encoder.encode(streamLine({ type: "error", error })));
      };

      try {
        controller.enqueue(encoder.encode(streamLine({ type: "step", id: "agent", label: "Thinking…", status: "active" })));
        const maxToolRounds = 10;
        let round = 0;
        let lastContent = "";

        while (round < maxToolRounds) {
          const response = await openai.chat.completions.create({
            model,
            messages,
            tools: AGENT_TOOLS,
            max_completion_tokens: 1024,
          });

          const choice = response.choices?.[0];
          if (!choice?.message) {
            sendError("No message in response.");
            break;
          }

          const msg = choice.message;
          lastContent = typeof msg.content === "string" ? msg.content : "";

          if (msg.tool_calls && msg.tool_calls.length > 0) {
            messages.push({ role: "assistant", content: msg.content ?? null, tool_calls: msg.tool_calls });
            const approvalCalls: PendingCall[] = [];
            const autoCalls: typeof msg.tool_calls = [];
            for (const tc of msg.tool_calls) {
              const name = tc.function?.name ?? "";
              const args = (() => {
                try {
                  return JSON.parse(tc.function?.arguments ?? "{}") as Record<string, unknown>;
                } catch {
                  return {};
                }
              })();
              if (toolRequiresApproval(name)) {
                approvalCalls.push({ id: tc.id!, name, args });
              } else {
                autoCalls.push(tc);
              }
            }

            for (const tc of autoCalls) {
              const name = tc.function?.name ?? "";
              const args = (() => {
                try {
                  return JSON.parse(tc.function?.arguments ?? "{}") as Record<string, unknown>;
                } catch {
                  return {};
                }
              })();
              controller.enqueue(encoder.encode(streamLine({ type: "step", id: name, label: `Running ${name}…`, status: "active" })));
              const result = await executeTool(name, args, { openai, jobTitle: params.job_title, location: params.location });
              messages.push({
                role: "tool",
                tool_call_id: tc.id!,
                content: result,
              });
              controller.enqueue(encoder.encode(streamLine({ type: "step", id: name, label: name, status: "done" })));
            }

            if (approvalCalls.length > 0) {
              const serializableMessages: unknown[] = messages.map((m) => {
                if (m.role === "assistant" && "tool_calls" in m && m.tool_calls) {
                  return {
                    role: m.role,
                    content: m.content,
                    tool_calls: m.tool_calls.map((t) => ({
                      id: t.id,
                      type: "function" as const,
                      function: { name: t.function?.name ?? "", arguments: t.function?.arguments ?? "{}" },
                    })),
                  };
                }
                if (m.role === "tool" && "tool_call_id" in m) {
                  return { role: m.role, tool_call_id: m.tool_call_id, content: m.content };
                }
                return { role: m.role, content: (m as { content?: string }).content ?? "" };
              });
              const continuation = Buffer.from(
                JSON.stringify({ messages: serializableMessages, params }),
                "utf-8"
              ).toString("base64");
              controller.enqueue(
                encoder.encode(streamLine({ type: "pending_tool_calls", calls: approvalCalls, continuation }))
              );
              sentFinal = true;
              controller.close();
              return;
            }

            round++;
            continue;
          }

          sendDone(lastContent);
          break;
        }

        if (!sentFinal) sendDone(lastContent);
      } catch (err) {
        const message = err instanceof Error ? err.message : "Request failed";
        console.error("[api/agent/stream]", message, err);
        sendError(message);
      } finally {
        controller.close();
      }
    },
  });

  return new NextResponse(stream, {
    headers: {
      "Content-Type": "application/x-ndjson",
      "Cache-Control": "no-cache, no-store",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
