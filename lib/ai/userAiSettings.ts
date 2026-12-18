/**
 * Per-user AI key mode: platform (Seeknimbly keys) or BYOK (user key / self-host).
 * Secrets are encrypted at rest; public getters never return raw keys.
 */
import { getSupabaseAdmin } from "@/lib/supabase";
import {
  canEncryptByok,
  decryptSecret,
  encryptSecret,
  keyHint,
  sanitizeApiKey,
  sanitizeBaseUrl,
} from "@/lib/ai/byokCrypto";

export type AiKeyMode = "platform" | "byok";
export type ByokProvider = "openai" | "openrouter" | "openai_compatible";

export type UserAiSettingsPublic = {
  mode: AiKeyMode;
  byok_provider: ByokProvider | null;
  has_api_key: boolean;
  key_hint: string | null;
  base_url: string | null;
  custom_model: string | null;
  preferred_model_id: string | null;
};

export type UserAiCredentials = {
  mode: AiKeyMode;
  provider: ByokProvider | null;
  apiKey: string | null;
  baseUrl: string | null;
  customModel: string | null;
  preferredModelId: string | null;
};

type StoredRow = {
  email: string;
  mode: AiKeyMode;
  byok_provider: ByokProvider | null;
  encrypted_api_key: string | null;
  key_hint: string | null;
  base_url: string | null;
  custom_model: string | null;
  preferred_model_id: string | null;
};

const memoryStore = new Map<string, StoredRow>();

function hasSupabase(): boolean {
  return !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

function defaultPublic(): UserAiSettingsPublic {
  return {
    mode: "platform",
    byok_provider: null,
    has_api_key: false,
    key_hint: null,
    base_url: null,
    custom_model: null,
    preferred_model_id: null,
  };
}

function toPublic(row: StoredRow | null): UserAiSettingsPublic {
  if (!row) return defaultPublic();
  return {
    mode: row.mode,
    byok_provider: row.byok_provider,
    has_api_key: !!row.encrypted_api_key,
    key_hint: row.key_hint,
    base_url: row.base_url,
    custom_model: row.custom_model,
    preferred_model_id: row.preferred_model_id,
  };
}

async function loadRow(email: string): Promise<StoredRow | null> {
  const key = email.trim().toLowerCase();
  if (!hasSupabase()) {
    return memoryStore.get(key) ?? null;
  }
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("user_ai_settings")
      .select(
        "email, mode, byok_provider, encrypted_api_key, key_hint, base_url, custom_model, preferred_model_id"
      )
      .eq("email", key)
      .maybeSingle();
    if (error || !data) return memoryStore.get(key) ?? null;
    return data as StoredRow;
  } catch {
    return memoryStore.get(key) ?? null;
  }
}

async function saveRow(row: StoredRow): Promise<void> {
  const key = row.email.trim().toLowerCase();
  const normalized = { ...row, email: key };
  memoryStore.set(key, normalized);

  if (!hasSupabase()) return;

  const supabase = getSupabaseAdmin();
  const { error } = await supabase.from("user_ai_settings").upsert(
    {
      ...normalized,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "email" }
  );
  if (error) {
    // Keep memory copy so local/demo still works if the SQL migration is pending.
    console.warn("[user_ai_settings] upsert failed:", error.message);
  }
}

export async function getUserAiSettingsPublic(email: string): Promise<UserAiSettingsPublic> {
  return toPublic(await loadRow(email));
}

/** Decrypt credentials for server-side inference only. Never send to the client. */
export async function getUserAiCredentials(email: string): Promise<UserAiCredentials> {
  const row = await loadRow(email);
  if (!row) {
    return {
      mode: "platform",
      provider: null,
      apiKey: null,
      baseUrl: null,
      customModel: null,
      preferredModelId: null,
    };
  }
  let apiKey: string | null = null;
  if (row.encrypted_api_key) {
    try {
      apiKey = decryptSecret(row.encrypted_api_key);
    } catch (err) {
      console.error("[user_ai_settings] decrypt failed for", email, err);
      apiKey = null;
    }
  }
  return {
    mode: row.mode,
    provider: row.byok_provider,
    apiKey,
    baseUrl: row.base_url,
    customModel: row.custom_model,
    preferredModelId: row.preferred_model_id,
  };
}

export type UpsertUserAiSettingsInput = {
  mode: AiKeyMode;
  byok_provider?: ByokProvider | null;
  /** Omit or empty to keep existing key when updating other fields. */
  api_key?: string | null;
  base_url?: string | null;
  custom_model?: string | null;
  preferred_model_id?: string | null;
  /** When true, clear stored key. */
  clear_api_key?: boolean;
};

export async function upsertUserAiSettings(
  email: string,
  input: UpsertUserAiSettingsInput
): Promise<UserAiSettingsPublic> {
  if (!canEncryptByok() && input.mode === "byok" && input.api_key) {
    throw new Error("Server misconfiguration: cannot store BYOK keys without encryption secret");
  }

  const existing = await loadRow(email);
  const mode = input.mode;
  const provider =
    mode === "byok"
      ? (input.byok_provider ?? existing?.byok_provider ?? "openai_compatible")
      : null;

  let encrypted = existing?.encrypted_api_key ?? null;
  let hint = existing?.key_hint ?? null;

  if (input.clear_api_key) {
    encrypted = null;
    hint = null;
  } else if (typeof input.api_key === "string" && input.api_key.trim()) {
    const cleaned = sanitizeApiKey(input.api_key);
    if (cleaned.length < 8) throw new Error("API key looks too short");
    encrypted = encryptSecret(cleaned);
    hint = keyHint(cleaned);
  }

  if (mode === "byok" && !encrypted) {
    throw new Error("Bring-your-own-key mode requires an API key");
  }

  let baseUrl: string | null = null;
  if (mode === "byok") {
    const rawBase =
      input.base_url !== undefined ? input.base_url : existing?.base_url ?? null;
    baseUrl = sanitizeBaseUrl(rawBase);
    if (provider === "openai_compatible" && !baseUrl) {
      throw new Error("Self-hosted / compatible provider requires a base URL");
    }
  }

  const customModel =
    mode === "byok"
      ? (input.custom_model !== undefined
          ? input.custom_model?.trim() || null
          : existing?.custom_model ?? null)
      : null;

  const preferred =
    input.preferred_model_id !== undefined
      ? input.preferred_model_id?.trim() || null
      : existing?.preferred_model_id ?? null;

  const row: StoredRow = {
    email: email.trim().toLowerCase(),
    mode,
    byok_provider: provider,
    encrypted_api_key: encrypted,
    key_hint: hint,
    base_url: baseUrl,
    custom_model: customModel,
    preferred_model_id: preferred,
  };

  await saveRow(row);
  return toPublic(row);
}

export async function clearUserAiSettings(email: string): Promise<UserAiSettingsPublic> {
  const key = email.trim().toLowerCase();
  const row: StoredRow = {
    email: key,
    mode: "platform",
    byok_provider: null,
    encrypted_api_key: null,
    key_hint: null,
    base_url: null,
    custom_model: null,
    preferred_model_id: null,
  };
  await saveRow(row);
  return toPublic(row);
}

/** Test helper — wipe in-memory store between tests. */
export function __resetUserAiSettingsMemoryForTests(): void {
  memoryStore.clear();
}
