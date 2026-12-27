-- Per-game chat history and per-mode read cursors for Arena.

-- 1. Extend arena_room_reads to track read position per game mode.
alter table public.arena_room_reads
  add column if not exists game_mode text not null default 'all';

update public.arena_room_reads
set game_mode = 'all'
where game_mode is null or game_mode not in ('all', 'oga', 'race', 'word_rush');

alter table public.arena_room_reads
  drop constraint if exists arena_room_reads_pkey;

alter table public.arena_room_reads
  add constraint arena_room_reads_pkey primary key (user_id, room_id, game_mode);

alter table public.arena_room_reads
  drop constraint if exists arena_room_reads_game_mode_check;

alter table public.arena_room_reads
  add constraint arena_room_reads_game_mode_check
  check (game_mode in ('all', 'oga', 'race', 'word_rush'));

-- 2. Replace arena_mark_room_read with optional p_mode parameter.
-- Drop old 1-arg overload so 1-arg and 2-arg calls resolve unambiguously.
drop function if exists public.arena_mark_room_read(uuid);

create or replace function public.arena_mark_room_read(
  p_room_id uuid,
  p_mode text default 'all'
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_mode text := case
    when p_mode in ('oga', 'race', 'word_rush') then p_mode
    else 'all'
  end;
  v_stamp timestamptz := now() + interval '2 seconds';
begin
  if v_uid is null or p_room_id is null then
    return;
  end if;

  insert into public.arena_room_reads (user_id, room_id, game_mode, last_read_at)
  values (v_uid, p_room_id, v_mode, v_stamp)
  on conflict (user_id, room_id, game_mode)
  do update set last_read_at = greatest(public.arena_room_reads.last_read_at, excluded.last_read_at);

  if v_mode <> 'all' then
    insert into public.arena_room_reads (user_id, room_id, game_mode, last_read_at)
    values (v_uid, p_room_id, 'all', v_stamp)
    on conflict (user_id, room_id, game_mode)
    do update set last_read_at = greatest(public.arena_room_reads.last_read_at, excluded.last_read_at);
  end if;
end;
$$;

revoke all on function public.arena_mark_room_read(uuid, text) from public, anon;
grant execute on function public.arena_mark_room_read(uuid, text) to authenticated;

-- 3. Update arena_word_rush_state to upsert against the new 3-column primary key.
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
  v_stamp timestamptz := now() + interval '2 seconds';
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

  insert into public.arena_room_reads (user_id, room_id, game_mode, last_read_at)
  values (v_uid, v_room.id, 'word_rush', v_stamp)
  on conflict (user_id, room_id, game_mode)
  do update set last_read_at = greatest(public.arena_room_reads.last_read_at, excluded.last_read_at);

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

-- 4. Update arena_lobby_summary to return per-game latest messages and unread counts.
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
  v_fallback timestamptz := now() - interval '24 hours';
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
          'created_at', lm.created_at,
          'gameMode', case
            when coalesce(lm.kind, '') like 'oga_%' then 'oga'
            when coalesce(lm.kind, '') like 'wr_%' then 'word_rush'
            else 'race'
          end
        ) else null end,
        'latestOga', case when lm_oga.id is not null then jsonb_build_object(
          'handle', lm_oga.handle,
          'body', left(lm_oga.body, 90),
          'kind', lm_oga.kind,
          'created_at', lm_oga.created_at,
          'gameMode', 'oga'
        ) else null end,
        'latestRace', case when lm_race.id is not null then jsonb_build_object(
          'handle', lm_race.handle,
          'body', left(lm_race.body, 90),
          'kind', lm_race.kind,
          'created_at', lm_race.created_at,
          'gameMode', 'race'
        ) else null end,
        'latestWordRush', case when lm_wr.id is not null then jsonb_build_object(
          'handle', lm_wr.handle,
          'body', left(lm_wr.body, 90),
          'kind', lm_wr.kind,
          'created_at', lm_wr.created_at,
          'gameMode', 'word_rush'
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
        'unreadOga', coalesce(ur.unread_oga, 0),
        'unreadRace', coalesce(ur.unread_race, 0),
        'unreadWordRush', coalesce(ur.unread_wr, 0),
        'unreadCount', coalesce(ur.unread_oga, 0) + coalesce(ur.unread_race, 0) + coalesce(ur.unread_wr, 0)
      ) as item
    from public.arena_rooms r
    left join public.arena_room_reads rr_all
      on rr_all.room_id = r.id and rr_all.user_id = v_uid and rr_all.game_mode = 'all'
    left join public.arena_room_reads rr_oga
      on rr_oga.room_id = r.id and rr_oga.user_id = v_uid and rr_oga.game_mode = 'oga'
    left join public.arena_room_reads rr_race
      on rr_race.room_id = r.id and rr_race.user_id = v_uid and rr_race.game_mode = 'race'
    left join public.arena_room_reads rr_wr
      on rr_wr.room_id = r.id and rr_wr.user_id = v_uid and rr_wr.game_mode = 'word_rush'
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
    left join lateral (
      select am.id, am.handle, am.body, am.kind, am.created_at
      from public.arena_messages am
      where am.room_id = r.id and coalesce(am.kind, '') like 'oga_%'
      order by am.created_at desc
      limit 1
    ) lm_oga on true
    left join lateral (
      select am.id, am.handle, am.body, am.kind, am.created_at
      from public.arena_messages am
      where am.room_id = r.id
        and coalesce(am.kind, '') not like 'oga_%'
        and coalesce(am.kind, '') not like 'wr_%'
      order by am.created_at desc
      limit 1
    ) lm_race on true
    left join lateral (
      select am.id, am.handle, am.body, am.kind, am.created_at
      from public.arena_messages am
      where am.room_id = r.id and coalesce(am.kind, '') like 'wr_%'
      order by am.created_at desc
      limit 1
    ) lm_wr on true
    left join lateral (
      select
        count(*) filter (
          where coalesce(m2.kind, '') like 'oga_%'
            and m2.created_at > coalesce(rr_oga.last_read_at, rr_all.last_read_at, v_fallback)
        )::integer as unread_oga,
        count(*) filter (
          where coalesce(m2.kind, '') not like 'oga_%'
            and coalesce(m2.kind, '') not like 'wr_%'
            and m2.created_at > coalesce(rr_race.last_read_at, rr_all.last_read_at, v_fallback)
        )::integer as unread_race,
        count(*) filter (
          where coalesce(m2.kind, '') like 'wr_%'
            and m2.created_at > coalesce(rr_wr.last_read_at, rr_all.last_read_at, v_fallback)
        )::integer as unread_wr
      from public.arena_messages m2
      where m2.room_id = r.id
        and (m2.user_id is null or m2.user_id <> v_uid)
        and m2.created_at > least(
          coalesce(rr_oga.last_read_at, rr_all.last_read_at, v_fallback),
          coalesce(rr_race.last_read_at, rr_all.last_read_at, v_fallback),
          coalesce(rr_wr.last_read_at, rr_all.last_read_at, v_fallback)
        )
    ) ur on true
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
