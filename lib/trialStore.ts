export type TrialSignupRecord = {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  company_name: string | null;
  phone: string | null;
  token: string;
  token_expires_at: string;
  used_at: string | null;
};

const memorySignups = new Map<string, TrialSignupRecord>();

function hasSupabase(): boolean {
  return !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export function isLocalTrialMode(): boolean {
  if (process.env.ALLOW_LOCAL_TRIAL === "1") return true;
  return process.env.NODE_ENV !== "production" && !process.env.RESEND_API_KEY;
}

export async function insertTrialSignup(
  row: Omit<TrialSignupRecord, "id" | "used_at">
): Promise<TrialSignupRecord> {
  const record: TrialSignupRecord = {
    id: `local_${row.token.slice(0, 12)}`,
    used_at: null,
    ...row,
  };

  if (!hasSupabase()) {
    memorySignups.set(row.token, record);
    return record;
  }

  const { getSupabaseAdmin } = await import("@/lib/supabase");
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("trial_signups")
    .insert({
      email: row.email,
      first_name: row.first_name,
      last_name: row.last_name,
      company_name: row.company_name,
      phone: row.phone,
      token: row.token,
      token_expires_at: row.token_expires_at,
    })
    .select("id, email, first_name, last_name, company_name, phone, token, token_expires_at, used_at")
    .single();

  if (error || !data) throw new Error(error?.message ?? "Failed to insert trial signup");
  return data as TrialSignupRecord;
}

/**
 * Consume a magic-link token. Idempotent within expiry for Strict Mode remounts.
 */
export async function consumeTrialToken(token: string): Promise<TrialSignupRecord | null> {
  const nowIso = new Date().toISOString();

  if (!hasSupabase()) {
    const row = memorySignups.get(token);
    if (!row || row.token_expires_at <= nowIso) return null;
    if (!row.used_at) {
      row.used_at = nowIso;
      memorySignups.set(token, row);
    }
    return row;
  }

  const { getSupabaseAdmin } = await import("@/lib/supabase");
  const supabase = getSupabaseAdmin();

  const { data: existing } = await supabase
    .from("trial_signups")
    .select("id, email, first_name, last_name, company_name, phone, token, token_expires_at, used_at")
    .eq("token", token)
    .gt("token_expires_at", nowIso)
    .maybeSingle();

  if (!existing) return null;

  if (!existing.used_at) {
    const { error: updateError } = await supabase
      .from("trial_signups")
      .update({ used_at: nowIso })
      .eq("id", existing.id)
      .is("used_at", null);

    if (updateError) return null;
    return { ...(existing as TrialSignupRecord), used_at: nowIso };
  }

  return existing as TrialSignupRecord;
}

export function __resetMemoryTrialsForTests(): void {
  memorySignups.clear();
}
