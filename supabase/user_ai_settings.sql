-- Per-user AI key mode (platform vs bring-your-own-key).
-- Run in Supabase SQL editor. Secrets are stored encrypted by the app (AES-256-GCM).

create table if not exists public.user_ai_settings (
  email text primary key,
  mode text not null default 'platform' check (mode in ('platform', 'byok')),
  byok_provider text check (byok_provider is null or byok_provider in ('openai', 'openrouter', 'openai_compatible')),
  encrypted_api_key text,
  key_hint text,
  base_url text,
  custom_model text,
  preferred_model_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_user_ai_settings_mode on public.user_ai_settings (mode);
