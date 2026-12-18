import { getSupabaseAdmin } from "@/lib/supabase";
import { CREDITS_PER_REQUEST, FREE_TRIAL_CREDITS } from "@/lib/credits-constants";

export { CREDITS_PER_REQUEST, FREE_TRIAL_CREDITS };

export type CreditsAccount = {
  email: string;
  first_name: string | null;
  last_name: string | null;
  company_name: string | null;
  phone: string | null;
  credits_remaining: number;
};

function isAdminEmail(email: string): boolean {
  const admin = (process.env.ADMIN_EMAIL ?? process.env.AUTH_EMAIL)?.trim().toLowerCase();
  return !!admin && email.trim().toLowerCase() === admin;
}

/** In-memory fallback when Supabase is not configured (local/demo). */
const memoryAccounts = new Map<string, CreditsAccount>();

function hasSupabase(): boolean {
  return !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export async function upsertTrialAccount(params: {
  email: string;
  first_name?: string | null;
  last_name?: string | null;
  company_name?: string | null;
  phone?: string | null;
  credits?: number;
}): Promise<CreditsAccount> {
  const email = params.email.trim().toLowerCase();
  const credits = params.credits ?? FREE_TRIAL_CREDITS;
  const row: CreditsAccount = {
    email,
    first_name: params.first_name?.trim() || null,
    last_name: params.last_name?.trim() || null,
    company_name: params.company_name?.trim() || null,
    phone: params.phone?.trim() || null,
    credits_remaining: credits,
  };

  if (!hasSupabase()) {
    const existing = memoryAccounts.get(email);
    if (existing) {
      existing.first_name = row.first_name ?? existing.first_name;
      existing.last_name = row.last_name ?? existing.last_name;
      existing.company_name = row.company_name ?? existing.company_name;
      existing.phone = row.phone ?? existing.phone;
      if (existing.credits_remaining <= 0) existing.credits_remaining = credits;
      memoryAccounts.set(email, existing);
      return existing;
    }
    memoryAccounts.set(email, row);
    return row;
  }

  const selectCols = "email, first_name, last_name, company_name, phone, credits_remaining";
  const supabase = getSupabaseAdmin();
  const { data: existing } = await supabase.from("accounts").select(selectCols).eq("email", email).maybeSingle();

  if (existing) {
    const { data, error } = await supabase
      .from("accounts")
      .update({
        first_name: row.first_name ?? existing.first_name,
        last_name: row.last_name ?? existing.last_name,
        company_name: row.company_name ?? existing.company_name,
        phone: row.phone ?? existing.phone,
        updated_at: new Date().toISOString(),
      })
      .eq("email", email)
      .select(selectCols)
      .single();
    if (error || !data) throw new Error(error?.message ?? "Failed to update account");
    return data as CreditsAccount;
  }

  const { data, error } = await supabase
    .from("accounts")
    .insert({
      email,
      first_name: row.first_name,
      last_name: row.last_name,
      company_name: row.company_name,
      phone: row.phone,
      credits_remaining: credits,
    })
    .select(selectCols)
    .single();

  if (error || !data) throw new Error(error?.message ?? "Failed to create account");
  return data as CreditsAccount;
}

export async function getAccount(email: string): Promise<CreditsAccount | null> {
  const normalized = email.trim().toLowerCase();
  if (!hasSupabase()) {
    return memoryAccounts.get(normalized) ?? null;
  }
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("accounts")
    .select("email, first_name, last_name, company_name, phone, credits_remaining")
    .eq("email", normalized)
    .maybeSingle();
  if (error || !data) return null;
  return data as CreditsAccount;
}

export async function hasPaidAccess(email: string): Promise<boolean> {
  if (isAdminEmail(email)) return true;
  if (!hasSupabase()) return false;

  const supabase = getSupabaseAdmin();
  const { data } = await supabase
    .from("subscriptions")
    .select("status, trial_end, current_period_end")
    .eq("email", email.trim().toLowerCase())
    .maybeSingle();

  if (!data) return false;
  const now = new Date();
  const trialEnd = data.trial_end ? new Date(data.trial_end) : null;
  const periodEnd = data.current_period_end ? new Date(data.current_period_end) : null;
  const isTrialing = data.status === "trialing" && trialEnd && trialEnd > now;
  const isActive = data.status === "active" && periodEnd && periodEnd > now;
  return !!(isTrialing || isActive);
}

export type AccessState = {
  canAccess: boolean;
  reason: "admin" | "paid" | "credits" | "exhausted" | "none";
  credits_remaining: number;
  is_admin: boolean;
  has_paid: boolean;
};

export async function getAccessState(email: string): Promise<AccessState> {
  const normalized = email.trim().toLowerCase();
  if (isAdminEmail(normalized)) {
    return {
      canAccess: true,
      reason: "admin",
      credits_remaining: FREE_TRIAL_CREDITS,
      is_admin: true,
      has_paid: false,
    };
  }

  const paid = await hasPaidAccess(normalized);
  if (paid) {
    const account = await getAccount(normalized);
    return {
      canAccess: true,
      reason: "paid",
      credits_remaining: account?.credits_remaining ?? 0,
      is_admin: false,
      has_paid: true,
    };
  }

  const account = await getAccount(normalized);
  if (account && account.credits_remaining > 0) {
    return {
      canAccess: true,
      reason: "credits",
      credits_remaining: account.credits_remaining,
      is_admin: false,
      has_paid: false,
    };
  }

  if (account) {
    return {
      canAccess: false,
      reason: "exhausted",
      credits_remaining: 0,
      is_admin: false,
      has_paid: false,
    };
  }

  return {
    canAccess: false,
    reason: "none",
    credits_remaining: 0,
    is_admin: false,
    has_paid: false,
  };
}

/**
 * Consume one credit for a free-trial user. Paid/admin users are not charged.
 * Returns remaining credits, or null when the caller must stop (exhausted / no account).
 */
export async function consumeCreditIfNeeded(email: string): Promise<{
  allowed: boolean;
  credits_remaining: number;
  reason: AccessState["reason"];
}> {
  const access = await getAccessState(email);
  if (access.is_admin || access.has_paid) {
    return { allowed: true, credits_remaining: access.credits_remaining, reason: access.reason };
  }
  if (!access.canAccess || access.credits_remaining <= 0) {
    return { allowed: false, credits_remaining: 0, reason: access.reason };
  }

  const normalized = email.trim().toLowerCase();
  const next = Math.max(0, access.credits_remaining - CREDITS_PER_REQUEST);

  if (!hasSupabase()) {
    const row = memoryAccounts.get(normalized);
    if (!row) return { allowed: false, credits_remaining: 0, reason: "none" };
    row.credits_remaining = next;
    memoryAccounts.set(normalized, row);
    return {
      allowed: true,
      credits_remaining: next,
      reason: next > 0 ? "credits" : "exhausted",
    };
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("accounts")
    .update({
      credits_remaining: next,
      updated_at: new Date().toISOString(),
    })
    .eq("email", normalized)
    .gt("credits_remaining", 0)
    .select("credits_remaining")
    .maybeSingle();

  if (error || !data) {
    return { allowed: false, credits_remaining: 0, reason: "exhausted" };
  }

  return {
    allowed: true,
    credits_remaining: data.credits_remaining as number,
    reason: (data.credits_remaining as number) > 0 ? "credits" : "exhausted",
  };
}

/** Test helper — clear in-memory accounts between unit tests. */
export function __resetMemoryAccountsForTests(): void {
  memoryAccounts.clear();
}
