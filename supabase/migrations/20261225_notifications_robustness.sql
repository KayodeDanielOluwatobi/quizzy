-- Phase 1: Notification Robustness, Web Push Delivery, Dedupe, Retries & pg_cron.
-- No secrets are stored in this migration; vault entries are populated via service_role RPC.

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- 1. Device token health tracking & strict owner RLS
alter table public.device_tokens
  add column if not exists is_active boolean not null default true,
  add column if not exists last_error text,
  add column if not exists updated_at timestamptz not null default now();

create index if not exists device_tokens_user_active_idx
  on public.device_tokens (user_id)
  where is_active = true;

alter table public.device_tokens enable row level security;

drop policy if exists "device_tokens_select_own" on public.device_tokens;
create policy "device_tokens_select_own"
  on public.device_tokens for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "device_tokens_insert_own" on public.device_tokens;
create policy "device_tokens_insert_own"
  on public.device_tokens for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "device_tokens_update_own" on public.device_tokens;
create policy "device_tokens_update_own"
  on public.device_tokens for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "device_tokens_delete_own" on public.device_tokens;
create policy "device_tokens_delete_own"
  on public.device_tokens for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- 2. Scheduled notification dedupe, attempts, locking, and retry tracking
alter table public.scheduled_notifications
  add column if not exists dedupe_key text,
  add column if not exists attempts integer not null default 0,
  add column if not exists last_error text,
  add column if not exists locked_at timestamptz;

create unique index if not exists scheduled_notifications_dedupe_key_idx
  on public.scheduled_notifications (dedupe_key)
  where dedupe_key is not null;

create index if not exists scheduled_notifications_due_idx
  on public.scheduled_notifications (scheduled_for asc)
  where status = 'pending';

-- 3. Service-role helper to store cron URL + secret inside supabase_vault (never committed in SQL)
create or replace function public.set_notifications_cron_vault(
  p_url text,
  p_secret text
)
returns void
language plpgsql
security definer
set search_path = public, vault
as $$
declare
  v_url_id uuid;
  v_secret_id uuid;
begin
  if p_url is not null and btrim(p_url) <> '' then
    select id into v_url_id from vault.secrets where name = 'notifications_cron_url' limit 1;
    if v_url_id is null then
      perform vault.create_secret(btrim(p_url), 'notifications_cron_url', 'Sability notifications cron endpoint URL');
    else
      perform vault.update_secret(v_url_id, btrim(p_url), 'notifications_cron_url', 'Sability notifications cron endpoint URL');
    end if;
  end if;

  if p_secret is not null and btrim(p_secret) <> '' then
    select id into v_secret_id from vault.secrets where name = 'notifications_cron_secret' limit 1;
    if v_secret_id is null then
      perform vault.create_secret(btrim(p_secret), 'notifications_cron_secret', 'Bearer CRON_SECRET for notifications dispatcher');
    else
      perform vault.update_secret(v_secret_id, btrim(p_secret), 'notifications_cron_secret', 'Bearer CRON_SECRET for notifications dispatcher');
    end if;
  end if;
end;
$$;

revoke all on function public.set_notifications_cron_vault(text, text) from public, anon, authenticated;
grant execute on function public.set_notifications_cron_vault(text, text) to service_role;

-- 4. Read-only check helper for service_role verification (never leaks secret values)
create or replace function public.check_notifications_cron_status()
returns jsonb
language plpgsql
security definer
set search_path = public, vault, cron
as $$
declare
  v_has_url boolean;
  v_has_secret boolean;
  v_job_active boolean;
  v_schedule text;
begin
  select exists(select 1 from vault.secrets where name = 'notifications_cron_url') into v_has_url;
  select exists(select 1 from vault.secrets where name = 'notifications_cron_secret') into v_has_secret;
  select active, schedule into v_job_active, v_schedule
  from cron.job
  where jobname = 'sability-notifications-15m'
  limit 1;

  return jsonb_build_object(
    'hasUrl', coalesce(v_has_url, false),
    'hasSecret', coalesce(v_has_secret, false),
    'jobActive', coalesce(v_job_active, false),
    'schedule', v_schedule
  );
end;
$$;

revoke all on function public.check_notifications_cron_status() from public, anon, authenticated;
grant execute on function public.check_notifications_cron_status() to service_role;

-- 5. Dispatcher called every 15 minutes by pg_cron via pg_net
create or replace function public.dispatch_notifications_cron()
returns void
language plpgsql
security definer
set search_path = public, vault, net
as $$
declare
  v_url text;
  v_secret text;
begin
  select decrypted_secret into v_url
  from vault.decrypted_secrets
  where name = 'notifications_cron_url'
  limit 1;

  select decrypted_secret into v_secret
  from vault.decrypted_secrets
  where name = 'notifications_cron_secret'
  limit 1;

  if v_url is null or btrim(v_url) = '' or v_secret is null or btrim(v_secret) = '' then
    return;
  end if;

  perform net.http_post(
    url := btrim(v_url),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || btrim(v_secret)
    ),
    body := '{}'::jsonb
  );
end;
$$;

revoke all on function public.dispatch_notifications_cron() from public, anon, authenticated;
grant execute on function public.dispatch_notifications_cron() to service_role;

-- 6. Idempotently schedule 15-minute cron job
do $$
begin
  if exists (select 1 from cron.job where jobname = 'sability-notifications-15m') then
    perform cron.unschedule('sability-notifications-15m');
  end if;
  perform cron.schedule(
    'sability-notifications-15m',
    '*/15 * * * *',
    $cron$select public.dispatch_notifications_cron();$cron$
  );
end $$;
