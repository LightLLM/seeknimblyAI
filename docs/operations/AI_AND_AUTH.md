# Auth providers & AI model stack

**Date:** 2026-12-18 (America/Vancouver)  
**Claim level:** Engineering. OAuth and multi-provider AI are **wired in code**; production needs client IDs and API keys in Vercel.

## How people sign in (without typing email into our form)

| Method | Status | Credits |
|---|---|---|
| Google OAuth | Code ready — set `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | 1,000 on first sign-in |
| Microsoft (Entra ID / Azure AD) | Code ready — set `AZURE_AD_CLIENT_ID` / `SECRET` / `TENANT_ID` | 1,000 on first sign-in |
| GitHub OAuth | Code ready — set `GITHUB_ID` / `GITHUB_SECRET` | 1,000 on first sign-in |
| Corporate email magic link | Live (needs Resend domain verified) | 1,000 after verify |
| Admin credentials | Env `AUTH_EMAIL` / `AUTH_PASSWORD` | Admin bypass |

**Privacy honesty:** OAuth means users do **not** type an email into Seeknimbly’s form. The identity provider still shares an email address (or Apple-style private relay if we add Apple later) so we can attach credits. Fully anonymous access is not supported while credits are email-keyed.

Callback URLs to register with each IdP:

- `https://seeknimblyai.vercel.app/api/auth/callback/google`
- `https://seeknimblyai.vercel.app/api/auth/callback/azure-ad`
- `https://seeknimblyai.vercel.app/api/auth/callback/github`

## What AI models / providers we use

**Chat window:** users pick a **key source** (Seeknimbly models vs bring-your-own) and a model from the header (`GET /api/ai/models`, `GET/PUT /api/ai/settings`). Selection is sent as `model` on `/api/agents/*/stream` and `/api/hr/stream`.

### Platform vs bring-your-own key (BYOK)

| Mode | Who pays inference | Credits | Where to configure |
|---|---|---|---|
| **Seeknimbly models** (`platform`) | Platform env keys | 1 credit / request | Admin: `OPENAI_API_KEY` / `OPENROUTER_API_KEY` |
| **Bring your own key** (`byok`) | User’s OpenAI, OpenRouter, or self-hosted endpoint | No credit burn | Chat header → key source panel |

Self-hosted (Nebius / Nscale / RunPod / Lambda / vLLM): provider `openai_compatible` + base URL + API key + deploy model name. Keys are encrypted at rest (`BYOK_ENCRYPTION_KEY` or `NEXTAUTH_SECRET`); the API never returns the raw key—only a `••••last4` hint. Run `supabase/user_ai_settings.sql` in Supabase.

**Catalog (`lib/ai/modelCatalog.ts`):**

| Kind | Examples | Needs |
|---|---|---|
| Proprietary | GPT-4o, GPT-4o mini | `OPENAI_API_KEY` **or** user OpenAI BYOK |
| Proprietary (via OpenRouter) | Claude Sonnet | `OPENROUTER_API_KEY` **or** user OpenRouter BYOK |
| **Open-weights** | Llama 3.3 70B, Llama 3.1 8B, Mistral Small, Qwen 2.5 72B, DeepSeek V3, Gemma 2 27B, Phi-4 | `OPENROUTER_API_KEY` **or** user OpenRouter / self-hosted BYOK |
| **My self-hosted model** | `custom-self-hosted` | User BYOK `openai_compatible` base URL + model name |

Unavailable options appear disabled in the UI with a short reason (no secrets exposed).

**Multi-provider layer (`lib/ai/provider.ts`):**

| Provider | Env | Role |
|---|---|---|
| OpenAI | `OPENAI_API_KEY` | Direct frontier API |
| Anthropic | `ANTHROPIC_API_KEY` | Second lab (Messages API) |
| OpenRouter | `OPENROUTER_API_KEY` | Open-weights + multi-lab routing |
| Azure OpenAI | `AZURE_OPENAI_*` | Enterprise-hosted OpenAI models |

Set `AI_PROVIDER=openrouter,anthropic,openai` (and keys for at least two) so production is **not** single-vendor.

Inspect live config (no secrets): `GET /api/system/status` and `GET /api/ai/models`.

## Credit consumption (backend)

Gated routes call `requireAccessOrCredit` → `consumeCreditIfNeeded` (−1 per request for free-trial users). Exhausted users get HTTP 402 and the paywall.

Engineering tests: `lib/auth/oauthCredits.test.ts`, `lib/workflow.test.ts`.

## Databases

- Supabase `accounts` — credits  
- Supabase `trial_signups` — magic-link tokens  
- Supabase `subscriptions` — Stripe  
- Supabase `user_ai_settings` — platform vs BYOK mode + encrypted user keys  

Without Supabase, in-memory maps are used for local/demo only.
