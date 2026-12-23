-- Oga Pass Oga: server-authoritative turn-based arena mode.
-- Answers live in a service_role-only table so Realtime/clients can never leak them.

create table if not exists public.arena_oga_sessions (
  room_id uuid primary key references public.arena_rooms(id) on delete cascade,
  session_id uuid not null default gen_random_uuid(),
  player_user_id uuid references auth.users(id) on delete set null,
  player_handle text,
  q_index integer not null default 0,
  points integer not null default 0,
  safe_points integer not null default 0,
  question_text text,
  question_image_url text,
  options jsonb,
  eliminated_indices jsonb not null default '[]'::jsonb,
  lifeline_5050_used boolean not null default false,
  lifeline_ask_used boolean not null default false,
  ask_ends_at timestamptz,
  question_ends_at timestamptz,
  status text not null default 'idle' check (status in ('idle', 'active')),
  used_questions jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.arena_oga_answers (
  room_id uuid primary key references public.arena_rooms(id) on delete cascade,
  session_id uuid not null,
  q_index integer not null,
  correct_index integer not null check (correct_index between 0 and 3),
  explanation text not null default ''
);

create table if not exists public.arena_oga_queue (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.arena_rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  handle text not null,
  joined_at timestamptz not null default now(),
  unique (room_id, user_id)
);

create index if not exists arena_oga_queue_room_joined_idx
  on public.arena_oga_queue (room_id, joined_at asc);

create table if not exists public.arena_oga_votes (
  session_id uuid not null,
  q_index integer not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  choice_index integer not null check (choice_index between 0 and 3),
  created_at timestamptz not null default now(),
  primary key (session_id, q_index, user_id)
);

alter table public.arena_oga_sessions enable row level security;
alter table public.arena_oga_answers enable row level security;
alter table public.arena_oga_queue enable row level security;
alter table public.arena_oga_votes enable row level security;

drop policy if exists "oga_sessions_select_auth" on public.arena_oga_sessions;
create policy "oga_sessions_select_auth"
  on public.arena_oga_sessions for select
  to authenticated
  using (true);

drop policy if exists "oga_queue_select_auth" on public.arena_oga_queue;
create policy "oga_queue_select_auth"
  on public.arena_oga_queue for select
  to authenticated
  using (true);

drop policy if exists "oga_votes_select_auth" on public.arena_oga_votes;
create policy "oga_votes_select_auth"
  on public.arena_oga_votes for select
  to authenticated
  using (true);

-- Explicitly no policies on arena_oga_answers -> service_role only.

do $$
begin
  alter publication supabase_realtime add table public.arena_oga_sessions;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.arena_oga_queue;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.arena_oga_votes;
exception when duplicate_object then null;
end $$;
