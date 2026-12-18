create table if not exists public.study_sponsors (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subtitle text not null,
  cta_label text not null default 'Learn more',
  cta_url text not null,
  badge_text text not null default 'Campus Spotlight',
  image_url text,
  target_schools text[] not null default '{}',
  target_tracks text[] not null default '{}',
  target_departments text[] not null default '{}',
  verified boolean not null default true,
  active boolean not null default true,
  priority integer not null default 0,
  starts_at timestamptz not null default now(),
  expires_at timestamptz,
  clicks integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_study_sponsors_active_priority
  on public.study_sponsors (priority desc, created_at desc)
  where active = true;

alter table public.study_sponsors enable row level security;

drop policy if exists "Authenticated users can read active study sponsors" on public.study_sponsors;
create policy "Authenticated users can read active study sponsors"
  on public.study_sponsors
  for select
  to authenticated
  using (
    active = true
    and starts_at <= now()
    and (expires_at is null or expires_at > now())
  );

create or replace function public.increment_sponsor_click(p_sponsor_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Unauthorized';
  end if;

  update public.study_sponsors
  set clicks = clicks + 1
  where id = p_sponsor_id
    and active = true
    and starts_at <= now()
    and (expires_at is null or expires_at > now());
end;
$$;

revoke all on function public.increment_sponsor_click(uuid) from public;
grant execute on function public.increment_sponsor_click(uuid) to authenticated;
