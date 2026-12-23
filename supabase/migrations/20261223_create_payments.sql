-- Paystack one-time fixed-duration pass payments.
-- Only service_role can insert/update payments or mutate profile plan columns.

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  reference text not null unique,
  provider text not null default 'paystack' check (provider in ('paystack')),
  plan_id text not null check (plan_id in ('monthly', 'quarterly', 'yearly')),
  amount_kobo integer not null check (amount_kobo > 0),
  currency text not null default 'NGN' check (currency = 'NGN'),
  duration_days integer not null check (duration_days > 0),
  status text not null default 'pending' check (status in ('pending', 'success', 'failed')),
  channel text,
  provider_transaction_id text,
  paid_at timestamptz,
  granted_until timestamptz,
  raw_metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists payments_user_created_idx
  on public.payments (user_id, created_at desc);

create index if not exists payments_pending_idx
  on public.payments (status)
  where status = 'pending';

alter table public.payments enable row level security;

drop policy if exists "payments_select_own" on public.payments;
create policy "payments_select_own"
  on public.payments for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- Explicitly no insert/update/delete policies for anon or authenticated.

-- Atomic idempotent fulfillment called by service_role only (webhook + verify).
create or replace function public.fulfill_payment(
  p_reference text,
  p_amount_kobo integer,
  p_currency text,
  p_channel text default null,
  p_provider_transaction_id text default null,
  p_paid_at timestamptz default null,
  p_raw_metadata jsonb default '{}'::jsonb
)
returns table (
  applied boolean,
  user_id uuid,
  plan_id text,
  granted_until timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_payment public.payments%rowtype;
  v_current_expiry timestamptz;
  v_base_time timestamptz;
  v_new_expiry timestamptz;
begin
  select * into v_payment
  from public.payments
  where reference = p_reference
  for update;

  if not found then
    raise exception 'PAYMENT_NOT_FOUND';
  end if;

  if v_payment.status = 'success' then
    return query select false, v_payment.user_id, v_payment.plan_id, v_payment.granted_until;
    return;
  end if;

  if upper(coalesce(p_currency, '')) <> upper(v_payment.currency)
     or p_amount_kobo <> v_payment.amount_kobo then
    raise exception 'PAYMENT_AMOUNT_MISMATCH';
  end if;

  select p.plan_renews_at into v_current_expiry
  from public.profiles p
  where p.id = v_payment.user_id
  for update;

  v_base_time := greatest(coalesce(v_current_expiry, now()), now());
  v_new_expiry := v_base_time + make_interval(days => v_payment.duration_days);

  update public.profiles
  set plan = 'premium',
      plan_renews_at = v_new_expiry
  where id = v_payment.user_id;

  update public.payments
  set status = 'success',
      channel = coalesce(p_channel, channel),
      provider_transaction_id = coalesce(p_provider_transaction_id, provider_transaction_id),
      paid_at = coalesce(p_paid_at, paid_at, now()),
      granted_until = v_new_expiry,
      raw_metadata = coalesce(p_raw_metadata, raw_metadata, '{}'::jsonb),
      updated_at = now()
  where id = v_payment.id;

  return query select true, v_payment.user_id, v_payment.plan_id, v_new_expiry;
end;
$$;

revoke all on function public.fulfill_payment(text, integer, text, text, text, timestamptz, jsonb)
  from public, anon, authenticated;
grant execute on function public.fulfill_payment(text, integer, text, text, text, timestamptz, jsonb)
  to service_role;
