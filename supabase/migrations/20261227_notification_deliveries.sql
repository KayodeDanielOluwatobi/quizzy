-- Phase 2: Transactional email & developer alert delivery tracking (idempotency log).
-- Strictly service_role access; no anon or authenticated policies.

create table if not exists public.notification_deliveries (
  id uuid primary key default gen_random_uuid(),
  event_type text not null,
  entity_key text not null,
  channel text not null check (channel in ('email_user', 'push_user', 'email_dev', 'push_dev')),
  recipient text not null,
  status text not null default 'pending' check (status in ('pending', 'sent', 'failed', 'skipped')),
  provider_id text,
  error text,
  created_at timestamptz not null default now(),
  unique (event_type, entity_key, channel)
);

create index if not exists notification_deliveries_created_idx
  on public.notification_deliveries (created_at desc);

create index if not exists notification_deliveries_event_created_idx
  on public.notification_deliveries (event_type, created_at desc);

alter table public.notification_deliveries enable row level security;

-- Explicitly no anon/authenticated policies; service_role bypasses RLS.

-- Lookup helper for resolving developer alert user ID by email (service_role only).
create or replace function public.get_user_id_by_email(p_email text)
returns uuid
language sql
security definer
set search_path = public, auth
as $$
  select id
  from auth.users
  where lower(email) = lower(btrim(p_email))
  limit 1;
$$;

revoke all on function public.get_user_id_by_email(text) from public, anon, authenticated;
grant execute on function public.get_user_id_by_email(text) to service_role;
