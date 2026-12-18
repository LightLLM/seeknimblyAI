-- Run in Supabase SQL editor. Free-trial accounts with 1,000 credits (no card until exhausted).

create table if not exists public.accounts (
  email text primary key,
  first_name text,
  last_name text,
  company_name text,
  phone text,
  credits_remaining integer not null default 1000,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_accounts_credits on public.accounts (credits_remaining);

-- Extend existing tables when re-running.
alter table public.accounts add column if not exists first_name text;
alter table public.accounts add column if not exists last_name text;
alter table public.trial_signups add column if not exists phone text;
alter table public.trial_signups add column if not exists first_name text;
alter table public.trial_signups add column if not exists last_name text;
