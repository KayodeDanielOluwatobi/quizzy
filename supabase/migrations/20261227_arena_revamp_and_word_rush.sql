-- Arena Revamp + Word Rush (schema & SECURITY DEFINER RPCs only; ZERO answers committed).

-- 1. First-time vs returning Arena tab preference per account
alter table public.profiles
  add column if not exists arena_seen boolean not null default false;

-- 2. Per-user, per-room read cursor for real unread counts in Chats view
create table if not exists public.arena_room_reads (
  user_id uuid not null references auth.users(id) on delete cascade,
  room_id uuid not null references public.arena_rooms(id) on delete cascade,
  last_read_at timestamptz not null default now(),
  primary key (user_id, room_id)
);

alter table public.arena_room_reads enable row level security;

drop policy if exists "arena_room_reads_select_own" on public.arena_room_reads;
create policy "arena_room_reads_select_own"
  on public.arena_room_reads for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "arena_room_reads_insert_own" on public.arena_room_reads;
create policy "arena_room_reads_insert_own"
  on public.arena_room_reads for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "arena_room_reads_update_own" on public.arena_room_reads;
create policy "arena_room_reads_update_own"
  on public.arena_room_reads for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 3. Mark Arena tab seen for current user
create or replace function public.arena_mark_seen()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    return;
  end if;
  update public.profiles
  set arena_seen = true
  where id = v_uid and arena_seen = false;
end;
$$;

revoke all on function public.arena_mark_seen() from public, anon;
grant execute on function public.arena_mark_seen() to authenticated;

-- 4. Mark a room read for current user
create or replace function public.arena_mark_room_read(p_room_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null or p_room_id is null then
    return;
  end if;
  insert into public.arena_room_reads (user_id, room_id, last_read_at)
  values (v_uid, p_room_id, now())
  on conflict (user_id, room_id)
  do update set last_read_at = now();
end;
$$;

revoke all on function public.arena_mark_room_read(uuid) from public, anon;
grant execute on function public.arena_mark_room_read(uuid) to authenticated;

-- 5. Locked Word Rush bank (zero client policies, service_role / definer only)
create table if not exists public.arena_word_rush_bank (
  id uuid primary key default gen_random_uuid(),
  room_slug text not null,
  clue text not null,
  answer text not null,
  difficulty smallint not null default 1,
  created_at timestamptz not null default now(),
  unique (room_slug, answer)
);

alter table public.arena_word_rush_bank enable row level security;
revoke all on table public.arena_word_rush_bank from public, anon, authenticated;
grant select, insert, update, delete on table public.arena_word_rush_bank to service_role;

-- 6. Locked Word Rush sessions (zero client policies; never exposes current_answer directly)
create table if not exists public.arena_word_rush_sessions (
  room_id uuid primary key references public.arena_rooms(id) on delete cascade,
  session_id uuid not null default gen_random_uuid(),
  status text not null default 'idle' check (status in ('idle', 'active')),
  round_number integer not null default 0,
  total_rounds integer not null default 15,
  current_clue text,
  masked_pattern text,
  first_letter text,
  word_length integer,
  hint_used boolean not null default false,
  hint_pattern text,
  current_answer text,
  round_starts_at timestamptz,
  round_ends_at timestamptz,
  streak_user_id uuid,
  streak_handle text,
  streak_count integer not null default 0,
  used_bank_ids uuid[] not null default '{}',
  updated_at timestamptz not null default now()
);

alter table public.arena_word_rush_sessions enable row level security;
revoke all on table public.arena_word_rush_sessions from public, anon, authenticated;
grant select, insert, update, delete on table public.arena_word_rush_sessions to service_role;

-- 7. Helper: mask a word with first letter + blanks (or reveal extra letters for hint)
create or replace function public._wr_mask_word(
  p_answer text,
  p_reveal_hint boolean default false
)
returns text
language plpgsql
immutable
set search_path = public
as $$
declare
  v_clean text := upper(btrim(coalesce(p_answer, '')));
  v_len integer := char_length(v_clean);
  v_out text := '';
  v_i integer;
  v_ch text;
  v_mid integer;
begin
  if v_len = 0 then
    return '';
  end if;
  v_mid := greatest(2, (v_len + 1) / 2);
  for v_i in 1..v_len loop
    v_ch := substr(v_clean, v_i, 1);
    if v_ch = ' ' then
      v_out := v_out || '  ';
    elsif v_ch = '-' then
      v_out := v_out || '- ';
    elsif v_i = 1 then
      v_out := v_out || v_ch || ' ';
    elsif p_reveal_hint and (v_i = v_len or (v_len >= 6 and v_i = v_mid)) then
      v_out := v_out || v_ch || ' ';
    else
      v_out := v_out || '_ ';
    end if;
  end loop;
  return rtrim(v_out);
end;
$$;

revoke all on function public._wr_mask_word(text, boolean) from public, anon, authenticated;

-- 8. Helper: pick next Word Rush clue/answer from locked bank
create or replace function public._wr_pick_entry(
  p_slug text,
  p_used uuid[]
)
returns public.arena_word_rush_bank
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.arena_word_rush_bank%rowtype;
begin
  select * into v_row
  from public.arena_word_rush_bank
  where room_slug = p_slug
    and (p_used is null or not (id = any(p_used)))
  order by random()
  limit 1;

  if not found then
    select * into v_row
    from public.arena_word_rush_bank
    where room_slug = p_slug
    order by random()
    limit 1;
  end if;

  if not found then
    select * into v_row
    from public.arena_word_rush_bank
    order by random()
    limit 1;
  end if;

  return v_row;
end;
$$;

revoke all on function public._wr_pick_entry(text, uuid[]) from public, anon, authenticated;

-- 9. Helper: sanitize Word Rush session for client (NEVER includes current_answer)
create or replace function public._wr_public_session(p_s public.arena_word_rush_sessions)
returns jsonb
language sql
immutable
set search_path = public
as $$
  select jsonb_build_object(
    'room_id', p_s.room_id,
    'session_id', p_s.session_id,
    'status', p_s.status,
    'round_number', p_s.round_number,
    'total_rounds', p_s.total_rounds,
    'current_clue', case when p_s.status = 'active' then p_s.current_clue else null end,
    'masked_pattern', case when p_s.status = 'active' then p_s.masked_pattern else null end,
    'first_letter', case when p_s.status = 'active' then p_s.first_letter else null end,
    'word_length', case when p_s.status = 'active' then p_s.word_length else null end,
    'hint_used', p_s.hint_used,
    'hint_pattern', case when p_s.status = 'active' and p_s.hint_used then p_s.hint_pattern else null end,
    'round_starts_at', case when p_s.status = 'active' then p_s.round_starts_at else null end,
    'round_ends_at', case when p_s.status = 'active' then p_s.round_ends_at else null end,
    'streak_handle', p_s.streak_handle,
    'streak_count', p_s.streak_count
  );
$$;

revoke all on function public._wr_public_session(public.arena_word_rush_sessions) from public, anon, authenticated;

-- 10. Unified Lobby Summary RPC for Phase 1 Arena tab (real data only)
create or replace function public.arena_lobby_summary()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_arena_seen boolean := false;
  v_user_track text := 'university';
  v_rooms jsonb := '[]'::jsonb;
  v_leaders jsonb := '[]'::jsonb;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Unauthorized.');
  end if;

  select coalesce(arena_seen, false), coalesce(nullif(study_track, ''), 'university')
  into v_arena_seen, v_user_track
  from public.profiles
  where id = v_uid;

  select coalesce(jsonb_agg(item order by sort_live desc, sort_created asc), '[]'::jsonb)
  into v_rooms
  from (
    select
      r.created_at as sort_created,
      case
        when oga.status = 'active' then 3
        when wr.status = 'active' and wr.round_ends_at > now() then 2
        when rnd.id is not null then 1
        else 0
      end as sort_live,
      jsonb_build_object(
        'id', r.id,
        'slug', r.slug,
        'name', r.name,
        'description', r.description,
        'category', r.category,
        'mode', r.mode,
        'track_scope', r.track_scope,
        'is_pro_only', r.is_pro_only,
        'latestMessage', case when lm.id is not null then jsonb_build_object(
          'handle', lm.handle,
          'body', left(lm.body, 90),
          'kind', lm.kind,
          'created_at', lm.created_at
        ) else null end,
        'activeOga', case when oga.status = 'active' then jsonb_build_object(
          'room_id', oga.room_id,
          'player_handle', oga.player_handle,
          'q_index', oga.q_index,
          'points', oga.points,
          'safe_points', oga.safe_points,
          'question_ends_at', oga.question_ends_at,
          'status', oga.status
        ) else null end,
        'activeRace', case when rnd.id is not null then jsonb_build_object(
          'id', rnd.id,
          'ends_at', rnd.ends_at
        ) else null end,
        'activeWordRush', case when wr.status = 'active' and wr.round_ends_at > now() then jsonb_build_object(
          'round_number', wr.round_number,
          'total_rounds', wr.total_rounds,
          'round_ends_at', wr.round_ends_at
        ) else null end,
        'unreadCount', coalesce((
          select count(*)::integer
          from public.arena_messages m2
          where m2.room_id = r.id
            and (m2.user_id is null or m2.user_id <> v_uid)
            and m2.created_at > coalesce(rr.last_read_at, now() - interval '24 hours')
        ), 0)
      ) as item
    from public.arena_rooms r
    left join public.arena_room_reads rr
      on rr.room_id = r.id and rr.user_id = v_uid
    left join public.arena_oga_sessions oga
      on oga.room_id = r.id
    left join public.arena_word_rush_sessions wr
      on wr.room_id = r.id
    left join lateral (
      select ar.id, ar.ends_at
      from public.arena_rounds ar
      where ar.room_id = r.id and ar.status = 'live' and ar.ends_at > now()
      order by ar.starts_at desc
      limit 1
    ) rnd on true
    left join lateral (
      select am.id, am.handle, am.body, am.kind, am.created_at
      from public.arena_messages am
      where am.room_id = r.id
      order by am.created_at desc
      limit 1
    ) lm on true
    where r.track_scope = 'all' or r.track_scope = v_user_track
  ) sub;

  select coalesce(jsonb_agg(leader_row), '[]'::jsonb)
  into v_leaders
  from (
    select jsonb_build_object(
      'user_id', s.user_id,
      'handle', max(s.handle),
      'points', sum(s.points)::integer,
      'wins', sum(s.wins)::integer
    ) as leader_row
    from public.arena_scores s
    where s.updated_at >= now() - interval '7 days'
      and s.points > 0
    group by s.user_id
    order by sum(s.points) desc, sum(s.wins) desc
    limit 10
  ) l;

  return jsonb_build_object(
    'ok', true,
    'arenaSeen', v_arena_seen,
    'rooms', v_rooms,
    'weeklyLeaders', v_leaders,
    'serverTime', now()
  );
end;
$$;

revoke all on function public.arena_lobby_summary() from public, anon;
grant execute on function public.arena_lobby_summary() to authenticated;

-- 11. Word Rush RPC: load room + session + messages + scores (zero answers leaked)
create or replace function public.arena_word_rush_state(p_slug text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.arena_rooms%rowtype;
  v_profile public.profiles%rowtype;
  v_access_err text;
  v_session public.arena_word_rush_sessions%rowtype;
  v_msgs jsonb := '[]'::jsonb;
  v_scores jsonb := '[]'::jsonb;
  v_muted boolean := false;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Unauthorized.');
  end if;

  select * into v_room from public.arena_rooms where slug = btrim(p_slug) limit 1;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Room not found.');
  end if;

  select * into v_profile from public.profiles where id = v_uid;
  v_access_err := public._arena_check_access(
    v_room.track_scope, v_room.is_pro_only, v_profile.study_track, v_profile.plan, v_profile.plan_renews_at
  );
  if v_access_err is not null then
    return jsonb_build_object('ok', false, 'error', v_access_err, 'status', 403);
  end if;

  select * into v_session from public.arena_word_rush_sessions where room_id = v_room.id;
  if not found then
    insert into public.arena_word_rush_sessions (room_id) values (v_room.id)
    on conflict (room_id) do nothing;
    select * into v_session from public.arena_word_rush_sessions where room_id = v_room.id;
  end if;

  select coalesce(jsonb_agg(m order by m.created_at asc), '[]'::jsonb)
  into v_msgs
  from (
    select id, room_id, user_id, handle, body, kind, meta, created_at
    from public.arena_messages
    where room_id = v_room.id and kind like 'wr_%'
    order by created_at desc
    limit 60
  ) m;

  select coalesce(jsonb_agg(sc), '[]'::jsonb)
  into v_scores
  from (
    select user_id, handle, points, wins
    from public.arena_scores
    where room_id = v_room.id
    order by points desc, wins desc
    limit 10
  ) sc;

  select exists(
    select 1 from public.arena_mutes where user_id = v_uid and room_id = v_room.id
  ) into v_muted;

  insert into public.arena_room_reads (user_id, room_id, last_read_at)
  values (v_uid, v_room.id, now())
  on conflict (user_id, room_id) do update set last_read_at = now();

  return jsonb_build_object(
    'ok', true,
    'room', jsonb_build_object(
      'id', v_room.id,
      'slug', v_room.slug,
      'name', v_room.name,
      'description', v_room.description,
      'category', v_room.category,
      'is_pro_only', v_room.is_pro_only
    ),
    'session', public._wr_public_session(v_session),
    'messages', v_msgs,
    'scores', v_scores,
    'muted', v_muted,
    'serverTime', now()
  );
end;
$$;

revoke all on function public.arena_word_rush_state(text) from public, anon;
grant execute on function public.arena_word_rush_state(text) to authenticated;

-- 12. Word Rush RPC: start a 15-round game (30s per round)
create or replace function public.arena_word_rush_start(p_slug text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.arena_rooms%rowtype;
  v_profile public.profiles%rowtype;
  v_access_err text;
  v_session public.arena_word_rush_sessions%rowtype;
  v_entry public.arena_word_rush_bank%rowtype;
  v_now timestamptz := now();
  v_ends timestamptz := now() + interval '30 seconds';
  v_mask text;
  v_hint text;
  v_first text;
  v_msg public.arena_messages%rowtype;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Unauthorized.');
  end if;

  select * into v_room from public.arena_rooms where slug = btrim(p_slug) limit 1;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Room not found.');
  end if;

  select * into v_profile from public.profiles where id = v_uid;
  v_access_err := public._arena_check_access(
    v_room.track_scope, v_room.is_pro_only, v_profile.study_track, v_profile.plan, v_profile.plan_renews_at
  );
  if v_access_err is not null then
    return jsonb_build_object('ok', false, 'error', v_access_err);
  end if;

  insert into public.arena_word_rush_sessions (room_id) values (v_room.id)
  on conflict (room_id) do nothing;

  select * into v_session
  from public.arena_word_rush_sessions
  where room_id = v_room.id
  for update;

  if v_session.status = 'active' and v_session.round_ends_at > v_now then
    return jsonb_build_object(
      'ok', true,
      'alreadyLive', true,
      'session', public._wr_public_session(v_session),
      'serverTime', v_now
    );
  end if;

  v_entry := public._wr_pick_entry(v_room.slug, '{}'::uuid[]);
  if v_entry.id is null then
    return jsonb_build_object('ok', false, 'error', 'No Word Rush clues loaded yet.');
  end if;

  v_first := upper(left(btrim(v_entry.answer), 1));
  v_mask := public._wr_mask_word(v_entry.answer, false);
  v_hint := public._wr_mask_word(v_entry.answer, true);

  update public.arena_word_rush_sessions
  set session_id = gen_random_uuid(),
      status = 'active',
      round_number = 1,
      total_rounds = 15,
      current_clue = v_entry.clue,
      masked_pattern = v_mask,
      first_letter = v_first,
      word_length = char_length(btrim(v_entry.answer)),
      hint_used = false,
      hint_pattern = v_hint,
      current_answer = v_entry.answer,
      round_starts_at = v_now,
      round_ends_at = v_ends,
      streak_user_id = null,
      streak_handle = null,
      streak_count = 0,
      used_bank_ids = array[v_entry.id],
      updated_at = v_now
  where room_id = v_room.id
  returning * into v_session;

  insert into public.arena_messages (room_id, user_id, handle, body, kind, meta)
  values (
    v_room.id,
    null,
    'Word Rush Bot',
    v_entry.clue,
    'wr_clue',
    jsonb_build_object(
      'session_id', v_session.session_id,
      'round_number', 1,
      'total_rounds', 15,
      'masked_pattern', v_mask,
      'first_letter', v_first,
      'word_length', char_length(btrim(v_entry.answer)),
      'round_ends_at', v_ends
    )
  )
  returning * into v_msg;

  return jsonb_build_object(
    'ok', true,
    'alreadyLive', false,
    'session', public._wr_public_session(v_session),
    'newMessages', jsonb_build_array(to_jsonb(v_msg)),
    'serverTime', v_now
  );
end;
$$;

revoke all on function public.arena_word_rush_start(text) from public, anon;
grant execute on function public.arena_word_rush_start(text) to authenticated;

-- 13. Word Rush RPC: buy 1 hint for current round (-10 pts)
create or replace function public.arena_word_rush_hint(p_slug text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.arena_rooms%rowtype;
  v_profile public.profiles%rowtype;
  v_handle text;
  v_session public.arena_word_rush_sessions%rowtype;
  v_score integer := 0;
  v_updated_score public.arena_scores%rowtype;
  v_msg public.arena_messages%rowtype;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Unauthorized.');
  end if;

  select * into v_room from public.arena_rooms where slug = btrim(p_slug) limit 1;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Room not found.');
  end if;

  select * into v_profile from public.profiles where id = v_uid;
  v_handle := case
    when v_profile.username is not null and btrim(v_profile.username) <> '' then '@' || btrim(v_profile.username)
    else coalesce(nullif(btrim(v_profile.preferred_name), ''), 'Scholar')
  end;

  select * into v_session
  from public.arena_word_rush_sessions
  where room_id = v_room.id
  for update;

  if not found or v_session.status <> 'active' or v_session.round_ends_at <= now() then
    return jsonb_build_object('ok', false, 'error', 'No active round right now.');
  end if;

  if v_session.hint_used then
    return jsonb_build_object('ok', false, 'error', 'Hint already revealed for this round.');
  end if;

  select coalesce(points, 0) into v_score
  from public.arena_scores
  where room_id = v_room.id and user_id = v_uid
  for update;

  if coalesce(v_score, 0) < 10 then
    return jsonb_build_object('ok', false, 'error', 'You need at least 10 points in this room for a hint.');
  end if;

  update public.arena_scores
  set points = points - 10,
      handle = v_handle,
      updated_at = now()
  where room_id = v_room.id and user_id = v_uid
  returning * into v_updated_score;

  update public.arena_word_rush_sessions
  set hint_used = true,
      updated_at = now()
  where room_id = v_room.id
  returning * into v_session;

  insert into public.arena_messages (room_id, user_id, handle, body, kind, meta)
  values (
    v_room.id,
    null,
    'Word Rush Bot',
    v_handle || ' unlocked a hint (-10 pts): ' || v_session.hint_pattern,
    'wr_hint',
    jsonb_build_object(
      'session_id', v_session.session_id,
      'round_number', v_session.round_number,
      'hint_pattern', v_session.hint_pattern
    )
  )
  returning * into v_msg;

  return jsonb_build_object(
    'ok', true,
    'session', public._wr_public_session(v_session),
    'newMessages', jsonb_build_array(to_jsonb(v_msg)),
    'myScore', jsonb_build_object(
      'user_id', v_updated_score.user_id,
      'handle', v_updated_score.handle,
      'points', v_updated_score.points,
      'wins', v_updated_score.wins
    ),
    'serverTime', now()
  );
end;
$$;

revoke all on function public.arena_word_rush_hint(text) from public, anon;
grant execute on function public.arena_word_rush_hint(text) to authenticated;

-- 14. Word Rush RPC: submit guess or chat (single transaction, +20 pts, +15 XP)
create or replace function public.arena_word_rush_guess(
  p_slug text,
  p_text text,
  p_reply_to jsonb default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_text text := btrim(coalesce(p_text, ''));
  v_room public.arena_rooms%rowtype;
  v_profile public.profiles%rowtype;
  v_access_err text;
  v_handle text;
  v_session public.arena_word_rush_sessions%rowtype;
  v_now timestamptz := now();
  v_meta jsonb := '{}'::jsonb;
  v_chat_msg public.arena_messages%rowtype;
  v_win_msg public.arena_messages%rowtype;
  v_next_msg public.arena_messages%rowtype;
  v_new_msgs jsonb := '[]'::jsonb;
  v_won boolean := false;
  v_correct_ans text;
  v_streak integer := 1;
  v_next_entry public.arena_word_rush_bank%rowtype;
  v_next_round integer;
  v_next_ends timestamptz;
  v_next_mask text;
  v_next_hint text;
  v_next_first text;
  v_my_score public.arena_scores%rowtype;
  v_last_msg timestamptz;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Unauthorized.');
  end if;

  if v_text = '' or char_length(v_text) > 140 then
    return jsonb_build_object('ok', false, 'error', 'Type a short guess or message.');
  end if;

  select * into v_room from public.arena_rooms where slug = btrim(p_slug) limit 1;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Room not found.');
  end if;

  select * into v_profile from public.profiles where id = v_uid;
  v_access_err := public._arena_check_access(
    v_room.track_scope, v_room.is_pro_only, v_profile.study_track, v_profile.plan, v_profile.plan_renews_at
  );
  if v_access_err is not null then
    return jsonb_build_object('ok', false, 'error', v_access_err);
  end if;

  select max(created_at) into v_last_msg
  from public.arena_messages
  where user_id = v_uid and created_at > v_now - interval '1 second';
  if v_last_msg is not null then
    return jsonb_build_object('ok', false, 'error', 'Slow down a bit.');
  end if;

  v_handle := case
    when v_profile.username is not null and btrim(v_profile.username) <> '' then '@' || btrim(v_profile.username)
    else coalesce(nullif(btrim(v_profile.preferred_name), ''), 'Scholar')
  end;

  if p_reply_to is not null and jsonb_typeof(p_reply_to) = 'object' then
    v_meta := jsonb_build_object('reply_to', p_reply_to);
  end if;

  insert into public.arena_messages (room_id, user_id, handle, body, kind, meta)
  values (v_room.id, v_uid, v_handle, v_text, 'wr_chat', v_meta)
  returning * into v_chat_msg;

  select * into v_session
  from public.arena_word_rush_sessions
  where room_id = v_room.id
  for update;

  if found and v_session.status = 'active' and v_session.round_ends_at > v_now and v_session.current_answer is not null then
    if public.arena_is_guess_correct(v_text, jsonb_build_array(v_session.current_answer), 'type') then
      v_won := true;
      v_correct_ans := v_session.current_answer;
      v_streak := case
        when v_session.streak_user_id = v_uid then coalesce(v_session.streak_count, 0) + 1
        else 1
      end;

      insert into public.arena_scores (room_id, user_id, handle, points, wins, updated_at)
      values (v_room.id, v_uid, v_handle, 20, 1, v_now)
      on conflict (room_id, user_id) do update
      set handle = v_handle,
          points = public.arena_scores.points + 20,
          wins = public.arena_scores.wins + 1,
          updated_at = v_now
      returning * into v_my_score;

      update public.profiles
      set xp = coalesce(xp, 0) + 15
      where id = v_uid;

      insert into public.arena_messages (room_id, user_id, handle, body, kind, meta)
      values (
        v_room.id,
        null,
        'Word Rush Bot',
        v_handle || ' nailed it! Word: ' || upper(v_correct_ans) || ' (+20 pts' ||
          case when v_streak >= 2 then ', ' || v_streak || 'x streak!' else '' end || ')',
        'wr_winner',
        jsonb_build_object(
          'winner_handle', v_handle,
          'answer', upper(v_correct_ans),
          'points', 20,
          'xp', 15,
          'streak', v_streak
        )
      )
      returning * into v_win_msg;

      v_new_msgs := jsonb_build_array(to_jsonb(v_win_msg));

      if v_session.round_number >= v_session.total_rounds then
        update public.arena_word_rush_sessions
        set status = 'idle',
            current_clue = null,
            masked_pattern = null,
            first_letter = null,
            word_length = null,
            hint_used = false,
            hint_pattern = null,
            current_answer = null,
            round_starts_at = null,
            round_ends_at = null,
            streak_user_id = v_uid,
            streak_handle = v_handle,
            streak_count = v_streak,
            updated_at = v_now
        where room_id = v_room.id
        returning * into v_session;

        insert into public.arena_messages (room_id, user_id, handle, body, kind, meta)
        values (
          v_room.id,
          null,
          'Word Rush Bot',
          'Game over! 15 rounds completed. Tap Start Word Rush for a fresh match.',
          'wr_summary',
          jsonb_build_object('session_id', v_session.session_id)
        )
        returning * into v_next_msg;
        v_new_msgs := v_new_msgs || jsonb_build_array(to_jsonb(v_next_msg));
      else
        v_next_round := v_session.round_number + 1;
        v_next_ends := v_now + interval '30 seconds';
        v_next_entry := public._wr_pick_entry(v_room.slug, v_session.used_bank_ids);
        v_next_first := upper(left(btrim(v_next_entry.answer), 1));
        v_next_mask := public._wr_mask_word(v_next_entry.answer, false);
        v_next_hint := public._wr_mask_word(v_next_entry.answer, true);

        update public.arena_word_rush_sessions
        set round_number = v_next_round,
            current_clue = v_next_entry.clue,
            masked_pattern = v_next_mask,
            first_letter = v_next_first,
            word_length = char_length(btrim(v_next_entry.answer)),
            hint_used = false,
            hint_pattern = v_next_hint,
            current_answer = v_next_entry.answer,
            round_starts_at = v_now,
            round_ends_at = v_next_ends,
            streak_user_id = v_uid,
            streak_handle = v_handle,
            streak_count = v_streak,
            used_bank_ids = array_append(coalesce(used_bank_ids, '{}'::uuid[]), v_next_entry.id),
            updated_at = v_now
        where room_id = v_room.id
        returning * into v_session;

        insert into public.arena_messages (room_id, user_id, handle, body, kind, meta)
        values (
          v_room.id,
          null,
          'Word Rush Bot',
          v_next_entry.clue,
          'wr_clue',
          jsonb_build_object(
            'session_id', v_session.session_id,
            'round_number', v_next_round,
            'total_rounds', v_session.total_rounds,
            'masked_pattern', v_next_mask,
            'first_letter', v_next_first,
            'word_length', char_length(btrim(v_next_entry.answer)),
            'round_ends_at', v_next_ends
          )
        )
        returning * into v_next_msg;
        v_new_msgs := v_new_msgs || jsonb_build_array(to_jsonb(v_next_msg));
      end if;
    end if;
  end if;

  return jsonb_build_object(
    'ok', true,
    'won', v_won,
    'message', to_jsonb(v_chat_msg),
    'newMessages', v_new_msgs,
    'session', case when v_session.room_id is not null then public._wr_public_session(v_session) else null end,
    'myScore', case when v_won then jsonb_build_object(
      'user_id', v_my_score.user_id,
      'handle', v_my_score.handle,
      'points', v_my_score.points,
      'wins', v_my_score.wins
    ) else null end,
    'serverTime', v_now
  );
end;
$$;

revoke all on function public.arena_word_rush_guess(text, text, jsonb) from public, anon;
grant execute on function public.arena_word_rush_guess(text, text, jsonb) to authenticated;

-- 15. Word Rush RPC: expire timed-out round
create or replace function public.arena_word_rush_expire(
  p_slug text,
  p_session_id uuid,
  p_round_number integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.arena_rooms%rowtype;
  v_session public.arena_word_rush_sessions%rowtype;
  v_now timestamptz := now();
  v_timeout_msg public.arena_messages%rowtype;
  v_next_msg public.arena_messages%rowtype;
  v_new_msgs jsonb := '[]'::jsonb;
  v_next_entry public.arena_word_rush_bank%rowtype;
  v_next_round integer;
  v_next_ends timestamptz;
  v_next_mask text;
  v_next_hint text;
  v_next_first text;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Unauthorized.');
  end if;

  select * into v_room from public.arena_rooms where slug = btrim(p_slug) limit 1;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Room not found.');
  end if;

  select * into v_session
  from public.arena_word_rush_sessions
  where room_id = v_room.id
  for update;

  if not found
     or v_session.status <> 'active'
     or v_session.session_id <> p_session_id
     or v_session.round_number <> p_round_number
     or v_session.round_ends_at > v_now then
    return jsonb_build_object('ok', true, 'skipped', true, 'serverTime', v_now);
  end if;

  insert into public.arena_messages (room_id, user_id, handle, body, kind, meta)
  values (
    v_room.id,
    null,
    'Word Rush Bot',
    'Time up! Answer: ' || upper(coalesce(v_session.current_answer, '')),
    'wr_timeout',
    jsonb_build_object('answer', upper(coalesce(v_session.current_answer, '')))
  )
  returning * into v_timeout_msg;
  v_new_msgs := jsonb_build_array(to_jsonb(v_timeout_msg));

  if v_session.round_number >= v_session.total_rounds then
    update public.arena_word_rush_sessions
    set status = 'idle',
        current_clue = null,
        masked_pattern = null,
        first_letter = null,
        word_length = null,
        hint_used = false,
        hint_pattern = null,
        current_answer = null,
        round_starts_at = null,
        round_ends_at = null,
        streak_user_id = null,
        streak_handle = null,
        streak_count = 0,
        updated_at = v_now
    where room_id = v_room.id
    returning * into v_session;

    insert into public.arena_messages (room_id, user_id, handle, body, kind, meta)
    values (
      v_room.id,
      null,
      'Word Rush Bot',
      'Game over! 15 rounds completed. Tap Start Word Rush to play again.',
      'wr_summary',
      jsonb_build_object('session_id', v_session.session_id)
    )
    returning * into v_next_msg;
    v_new_msgs := v_new_msgs || jsonb_build_array(to_jsonb(v_next_msg));
  else
    v_next_round := v_session.round_number + 1;
    v_next_ends := v_now + interval '30 seconds';
    v_next_entry := public._wr_pick_entry(v_room.slug, v_session.used_bank_ids);
    v_next_first := upper(left(btrim(v_next_entry.answer), 1));
    v_next_mask := public._wr_mask_word(v_next_entry.answer, false);
    v_next_hint := public._wr_mask_word(v_next_entry.answer, true);

    update public.arena_word_rush_sessions
    set round_number = v_next_round,
        current_clue = v_next_entry.clue,
        masked_pattern = v_next_mask,
        first_letter = v_next_first,
        word_length = char_length(btrim(v_next_entry.answer)),
        hint_used = false,
        hint_pattern = v_next_hint,
        current_answer = v_next_entry.answer,
        round_starts_at = v_now,
        round_ends_at = v_next_ends,
        streak_user_id = null,
        streak_handle = null,
        streak_count = 0,
        used_bank_ids = array_append(coalesce(used_bank_ids, '{}'::uuid[]), v_next_entry.id),
        updated_at = v_now
    where room_id = v_room.id
    returning * into v_session;

    insert into public.arena_messages (room_id, user_id, handle, body, kind, meta)
    values (
      v_room.id,
      null,
      'Word Rush Bot',
      v_next_entry.clue,
      'wr_clue',
      jsonb_build_object(
        'session_id', v_session.session_id,
        'round_number', v_next_round,
        'total_rounds', v_session.total_rounds,
        'masked_pattern', v_next_mask,
        'first_letter', v_next_first,
        'word_length', char_length(btrim(v_next_entry.answer)),
        'round_ends_at', v_next_ends
      )
    )
    returning * into v_next_msg;
    v_new_msgs := v_new_msgs || jsonb_build_array(to_jsonb(v_next_msg));
  end if;

  return jsonb_build_object(
    'ok', true,
    'skipped', false,
    'session', public._wr_public_session(v_session),
    'newMessages', v_new_msgs,
    'serverTime', v_now
  );
end;
$$;

revoke all on function public.arena_word_rush_expire(text, uuid, integer) from public, anon;
grant execute on function public.arena_word_rush_expire(text, uuid, integer) to authenticated;
