-- Single-transaction, SECURITY DEFINER RPCs for Speed Race and Oga Pass Oga.
-- Cuts 6-9 sequential serverless->DB round trips down to 1 direct Postgres RPC call.
-- Keeps all answers inside locked server-only tables; never exposes them before close.

create extension if not exists fuzzystrmatch with schema extensions;

-- Performance indexes for cooldown checks, feed loads, and unseen-question lookups
create index if not exists arena_messages_user_created_idx
  on public.arena_messages (user_id, created_at desc)
  where user_id is not null;

create index if not exists arena_messages_room_created_idx
  on public.arena_messages (room_id, created_at desc);

create index if not exists arena_rounds_room_starts_idx
  on public.arena_rounds (room_id, starts_at desc);

-- Locked question bank (zero client policies, service/definer only)
create table if not exists public.arena_question_bank (
  id bigserial primary key,
  room_slug text not null,
  mode text not null check (mode in ('type', 'mcq')),
  difficulty smallint,
  question_text text not null,
  question_image_url text,
  options jsonb,
  accepted_answers jsonb not null,
  explanation text not null default '',
  duration_sec integer not null default 20,
  question_key text generated always as (
    md5(room_slug || '|' || mode || '|' || question_text || '|' || coalesce(options::text, ''))
  ) stored unique
);

create index if not exists arena_question_bank_room_mode_idx
  on public.arena_question_bank (room_slug, mode, difficulty);

alter table public.arena_question_bank enable row level security;
revoke all on table public.arena_question_bank from public, anon, authenticated;
grant select, insert, update, delete on table public.arena_question_bank to service_role;

-- Matching helpers matching src/lib/arenaQuestions.ts 1:1
create or replace function public.arena_normalize_guess(p_input text)
returns text
language sql
immutable
set search_path = public
as $$
  select btrim(
    regexp_replace(
      regexp_replace(lower(coalesce(p_input, '')), '[^a-z0-9[:space:]+-]+', ' ', 'g'),
      '[[:space:]]+',
      ' ',
      'g'
    )
  );
$$;

create or replace function public.arena_is_guess_correct(
  p_raw_guess text,
  p_accepted jsonb,
  p_mode text
)
returns boolean
language plpgsql
immutable
set search_path = public, extensions
as $$
declare
  v_guess text;
  v_raw_ans text;
  v_ans text;
begin
  v_guess := public.arena_normalize_guess(p_raw_guess);
  if v_guess = '' or p_accepted is null or jsonb_typeof(p_accepted) <> 'array' then
    return false;
  end if;

  for v_raw_ans in select jsonb_array_elements_text(p_accepted) loop
    v_ans := public.arena_normalize_guess(v_raw_ans);
    if v_ans = '' then
      continue;
    end if;
    if v_guess = v_ans then
      return true;
    end if;
    -- Allow 1-letter typo tolerance only on longer fast-type answers
    if p_mode = 'type'
       and char_length(v_ans) >= 6
       and abs(char_length(v_guess) - char_length(v_ans)) <= 1
       and char_length(v_guess) <= 140
       and char_length(v_ans) <= 140
       and extensions.levenshtein(v_guess, v_ans) <= 1 then
      return true;
    end if;
  end loop;

  return false;
end;
$$;

create or replace function public.arena_format_answer(
  p_accepted jsonb,
  p_options jsonb,
  p_mode text
)
returns text
language plpgsql
immutable
set search_path = public
as $$
declare
  v_first text;
  v_upper text;
  v_idx integer;
begin
  if p_accepted is null or jsonb_typeof(p_accepted) <> 'array' or jsonb_array_length(p_accepted) = 0 then
    return 'see explanation';
  end if;
  v_first := coalesce(p_accepted ->> 0, '');
  if v_first = '' then
    return 'see explanation';
  end if;

  if p_mode = 'mcq' and p_options is not null and jsonb_typeof(p_options) = 'array' then
    v_upper := upper(btrim(v_first));
    v_idx := case v_upper
      when 'A' then 0
      when 'B' then 1
      when 'C' then 2
      when 'D' then 3
      else -1
    end;
    if v_idx >= 0 and jsonb_array_length(p_options) > v_idx and (p_options ->> v_idx) is not null then
      return v_upper || '. ' || (p_options ->> v_idx);
    end if;
  end if;

  return upper(left(v_first, 1)) || substr(v_first, 2);
end;
$$;

-- Internal helper: pick unseen/stalest question for Speed Race
create or replace function public._arena_pick_speed_question(
  p_room_id uuid,
  p_slug text,
  p_force_mode text default 'type'
)
returns public.arena_question_bank
language plpgsql
security definer
set search_path = public
as $$
declare
  v_effective_slug text;
  v_total integer;
  v_stalest_take integer;
  v_picked public.arena_question_bank%rowtype;
begin
  if exists (select 1 from public.arena_question_bank where room_slug = p_slug) then
    v_effective_slug := p_slug;
  else
    v_effective_slug := 'general-knowledge';
  end if;

  -- Prefer unseen questions first (compared against last 200 rounds)
  with recent as (
    select question_text, row_number() over (order by starts_at desc) as rn
    from public.arena_rounds
    where room_id = p_room_id
    order by starts_at desc
    limit 200
  ),
  recent_dedup as (
    select question_text, min(rn) as last_seen
    from recent
    group by question_text
  ),
  pool as (
    select q.*
    from public.arena_question_bank q
    where q.room_slug = v_effective_slug
      and (p_force_mode is null or q.mode = p_force_mode)
  )
  select p.* into v_picked
  from pool p
  left join recent_dedup r on r.question_text = p.question_text
  where r.last_seen is null
  order by random()
  limit 1;

  if found then
    return v_picked;
  end if;

  -- All seen: pick randomly from the stalest third
  select count(*) into v_total
  from public.arena_question_bank
  where room_slug = v_effective_slug
    and (p_force_mode is null or mode = p_force_mode);

  if v_total = 0 then
    select * into v_picked
    from public.arena_question_bank
    where room_slug = v_effective_slug
    order by random()
    limit 1;
    return v_picked;
  end if;

  v_stalest_take := greatest(1, ceil(v_total / 3.0)::integer);

  with recent as (
    select question_text, row_number() over (order by starts_at desc) as rn
    from public.arena_rounds
    where room_id = p_room_id
    order by starts_at desc
    limit 200
  ),
  recent_dedup as (
    select question_text, min(rn) as last_seen
    from recent
    group by question_text
  ),
  ranked as (
    select q.*
    from public.arena_question_bank q
    left join recent_dedup r on r.question_text = q.question_text
    where q.room_slug = v_effective_slug
      and (p_force_mode is null or q.mode = p_force_mode)
    order by coalesce(r.last_seen, 999999) desc, random()
    limit v_stalest_take
  )
  select * into v_picked
  from ranked
  order by random()
  limit 1;

  return v_picked;
end;
$$;

-- Internal helper: pick graded MCQ for Oga Pass Oga
create or replace function public._arena_pick_oga_question(
  p_slug text,
  p_q_index integer,
  p_used jsonb default '[]'::jsonb
)
returns public.arena_question_bank
language plpgsql
security definer
set search_path = public
as $$
declare
  v_target_diff smallint;
  v_effective_slug text;
  v_picked public.arena_question_bank%rowtype;
begin
  v_target_diff := case
    when p_q_index <= 5 then 1
    when p_q_index <= 10 then 2
    when p_q_index <= 15 then 3
    else 4
  end;

  if exists (
    select 1 from public.arena_question_bank
    where room_slug = p_slug and mode = 'mcq' and options is not null
  ) then
    v_effective_slug := p_slug;
  else
    v_effective_slug := 'general-knowledge';
  end if;

  -- 1. Matching difficulty and not in used list
  select q.* into v_picked
  from public.arena_question_bank q
  where q.room_slug = v_effective_slug
    and q.mode = 'mcq'
    and q.options is not null
    and coalesce(q.difficulty, 2) = v_target_diff
    and not exists (
      select 1 from jsonb_array_elements_text(coalesce(p_used, '[]'::jsonb)) u(txt)
      where u.txt = q.question_text
    )
  order by random()
  limit 1;

  if found then
    return v_picked;
  end if;

  -- 2. Matching difficulty (allow repeat)
  select q.* into v_picked
  from public.arena_question_bank q
  where q.room_slug = v_effective_slug
    and q.mode = 'mcq'
    and q.options is not null
    and coalesce(q.difficulty, 2) = v_target_diff
  order by random()
  limit 1;

  if found then
    return v_picked;
  end if;

  -- 3. Any MCQ in room
  select q.* into v_picked
  from public.arena_question_bank q
  where q.room_slug = v_effective_slug
    and q.mode = 'mcq'
    and q.options is not null
  order by random()
  limit 1;

  return v_picked;
end;
$$;

-- Internal helper: room access check matching TS routes 1:1
create or replace function public._arena_check_access(
  p_track_scope text,
  p_is_pro_only boolean,
  p_user_track text,
  p_plan text,
  p_plan_renews_at timestamptz
)
returns text
language plpgsql
immutable
set search_path = public
as $$
declare
  v_scope text := coalesce(nullif(p_track_scope, ''), 'all');
  v_track text := coalesce(nullif(p_user_track, ''), 'university');
  v_is_pro boolean;
begin
  if v_scope <> 'all' and v_scope <> v_track then
    if v_scope = 'secondary' then
      return 'This arena room is only available to secondary school students.';
    elsif v_scope = 'university' then
      return 'This arena room is only available to university students.';
    elsif v_scope = 'scholarship' then
      return 'This arena room is only available to aptitude and scholarship candidates.';
    end if;
    return 'This arena room is not available for your study track.';
  end if;

  if coalesce(p_is_pro_only, false) then
    v_is_pro := (p_plan = 'premium') and (p_plan_renews_at is null or p_plan_renews_at > clock_timestamp());
    if not v_is_pro then
      return 'This arena room is only available to Sability Pro.';
    end if;
  end if;

  return null;
end;
$$;

-- RPC 1: Speed Race submit guess (1 DB round trip)
create or replace function public.arena_submit_guess(
  p_slug text,
  p_round_id uuid default null,
  p_text text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_user_id uuid := auth.uid();
  v_now timestamptz := clock_timestamp();
  v_slug text := lower(btrim(coalesce(p_slug, '')));
  v_text text := left(btrim(coalesce(p_text, '')), 140);
  v_room public.arena_rooms%rowtype;
  v_profile public.profiles%rowtype;
  v_access_err text;
  v_handle text;
  v_round public.arena_rounds%rowtype;
  v_has_round boolean := false;
  v_is_open boolean := false;
  v_correct boolean := false;
  v_msg public.arena_messages%rowtype;
  v_winner_msg public.arena_messages%rowtype;
  v_next_q_msg public.arena_messages%rowtype;
  v_winner_ms integer;
  v_time_sec text;
  v_answer_label text;
  v_score public.arena_scores%rowtype;
  v_next_seed public.arena_question_bank%rowtype;
  v_next_round public.arena_rounds%rowtype;
  v_round_number integer;
  v_next_ends_at timestamptz;
  v_next_starts_at timestamptz;
  v_safe_next_round jsonb;
begin
  if v_user_id is null then
    return jsonb_build_object('ok', false, 'status', 401, 'error', 'Unauthorized.');
  end if;

  if v_slug = '' or v_text = '' then
    return jsonb_build_object('ok', false, 'status', 400, 'error', 'Message cannot be empty.');
  end if;

  if v_text ~* '(https?://|www\.|t\.me/|wa\.me/|bit\.ly/)' then
    return jsonb_build_object('ok', false, 'status', 400, 'error', 'Links are not allowed inside quiz arenas.');
  end if;

  -- 400ms anti-spam cooldown per user
  if exists (
    select 1 from public.arena_messages
    where user_id = v_user_id
      and created_at > v_now - interval '400 milliseconds'
  ) then
    return jsonb_build_object('ok', false, 'status', 429, 'error', 'Easy! Wait a second before sending again.');
  end if;

  select * into v_room from public.arena_rooms where slug = v_slug limit 1;
  if not found then
    return jsonb_build_object('ok', false, 'status', 404, 'error', 'Room not found.');
  end if;

  select * into v_profile from public.profiles where id = v_user_id limit 1;
  v_access_err := public._arena_check_access(
    v_room.track_scope,
    v_room.is_pro_only,
    v_profile.study_track,
    v_profile.plan,
    v_profile.plan_renews_at
  );
  if v_access_err is not null then
    return jsonb_build_object('ok', false, 'status', 403, 'error', v_access_err);
  end if;

  v_handle := case
    when nullif(btrim(coalesce(v_profile.username, '')), '') is not null then '@' || btrim(v_profile.username)
    when nullif(btrim(coalesce(v_profile.preferred_name, '')), '') is not null then btrim(v_profile.preferred_name)
    else 'Scholar'
  end;

  -- Read candidate round without locking on the hot non-winning path
  if p_round_id is not null then
    select * into v_round
    from public.arena_rounds
    where id = p_round_id and room_id = v_room.id
    limit 1;
    v_has_round := found;
  end if;

  if not v_has_round then
    select * into v_round
    from public.arena_rounds
    where room_id = v_room.id and status = 'live'
    order by starts_at desc
    limit 1;
    v_has_round := found;
  end if;

  if v_has_round then
    v_is_open := (
      v_round.status = 'live'
      and v_round.winner_user_id is null
      and v_round.ends_at >= v_now
    );
    if v_is_open then
      v_correct := public.arena_is_guess_correct(
        v_text,
        v_round.accepted_answers,
        case when v_round.mode = 'mcq' then 'mcq' else 'type' end
      );
    end if;
  end if;

  -- Fast path: non-winning message
  if not v_correct or not v_has_round then
    insert into public.arena_messages (room_id, user_id, handle, body, kind, meta, created_at)
    values (v_room.id, v_user_id, v_handle, v_text, 'chat', '{}'::jsonb, v_now)
    returning * into v_msg;

    return jsonb_build_object(
      'ok', true,
      'won', false,
      'alreadyWon', (v_has_round and v_round.winner_user_id is not null),
      'expired', (v_has_round and v_round.ends_at < v_now and v_round.winner_user_id is null),
      'message', to_jsonb(v_msg),
      'serverTime', v_now
    );
  end if;

  -- Winning path: lock round row so only one player can win
  select * into v_round
  from public.arena_rounds
  where id = v_round.id
  for update;

  if v_round.status <> 'live' or v_round.winner_user_id is not null or v_round.ends_at < v_now then
    insert into public.arena_messages (room_id, user_id, handle, body, kind, meta, created_at)
    values (v_room.id, v_user_id, v_handle, v_text, 'chat', '{}'::jsonb, v_now)
    returning * into v_msg;

    return jsonb_build_object(
      'ok', true,
      'won', false,
      'alreadyWon', (v_round.winner_user_id is not null),
      'expired', (v_round.ends_at < v_now and v_round.winner_user_id is null),
      'message', to_jsonb(v_msg),
      'serverTime', v_now
    );
  end if;

  v_winner_ms := greatest(0, floor(extract(epoch from (v_now - v_round.starts_at)) * 1000)::integer);
  v_time_sec := to_char(v_winner_ms / 1000.0, 'FM999990.0');
  v_answer_label := public.arena_format_answer(v_round.accepted_answers, v_round.options, v_round.mode);

  -- Save user's winning message first
  insert into public.arena_messages (room_id, user_id, handle, body, kind, meta, created_at)
  values (v_room.id, v_user_id, v_handle, v_text, 'chat', '{}'::jsonb, v_now)
  returning * into v_msg;

  -- Close round
  update public.arena_rounds
  set status = 'won',
      winner_user_id = v_user_id,
      winner_handle = v_handle,
      winner_ms = v_winner_ms
  where id = v_round.id;

  -- Atomically increment room score and user XP
  insert into public.arena_scores (room_id, user_id, handle, points, wins, updated_at)
  values (v_room.id, v_user_id, v_handle, 10, 1, v_now)
  on conflict (room_id, user_id) do update set
    handle = excluded.handle,
    points = public.arena_scores.points + 10,
    wins = public.arena_scores.wins + 1,
    updated_at = v_now
  returning * into v_score;

  update public.profiles
  set xp = coalesce(xp, 0) + 10,
      updated_at = v_now
  where id = v_user_id;

  -- Announce winner
  insert into public.arena_messages (room_id, user_id, handle, body, kind, meta, created_at)
  values (
    v_room.id,
    null,
    'Sability Bot',
    btrim(v_handle || ' got it first in ' || v_time_sec || 's! (+10 pts) ' || coalesce(v_round.explanation, '')),
    'bot_winner',
    jsonb_build_object(
      'winner_handle', v_handle,
      'winner_ms', v_winner_ms,
      'answer', v_answer_label,
      'explanation', coalesce(v_round.explanation, ''),
      'points', 10,
      'xp', 10
    ),
    v_now + interval '1 millisecond'
  )
  returning * into v_winner_msg;

  -- Pick next question and create next live round
  v_next_seed := public._arena_pick_speed_question(v_room.id, v_room.slug, 'type');
  v_next_starts_at := v_now + interval '2 milliseconds';
  v_next_ends_at := v_next_starts_at + make_interval(secs => coalesce(v_next_seed.duration_sec, 22));

  insert into public.arena_rounds (
    room_id, question_text, mode, options, accepted_answers, explanation, starts_at, ends_at, status
  )
  values (
    v_room.id,
    v_next_seed.question_text,
    v_next_seed.mode,
    v_next_seed.options,
    v_next_seed.accepted_answers,
    coalesce(v_next_seed.explanation, ''),
    v_next_starts_at,
    v_next_ends_at,
    'live'
  )
  returning * into v_next_round;

  select count(*)::integer into v_round_number
  from public.arena_rounds
  where room_id = v_room.id;

  insert into public.arena_messages (room_id, user_id, handle, body, kind, meta, created_at)
  values (
    v_room.id,
    null,
    'Sability Bot',
    v_next_seed.question_text,
    'bot_question',
    jsonb_build_object(
      'round_id', v_next_round.id,
      'mode', v_next_round.mode,
      'options', v_next_round.options,
      'starts_at', v_next_round.starts_at,
      'ends_at', v_next_round.ends_at,
      'round_number', v_round_number
    ),
    v_next_starts_at
  )
  returning * into v_next_q_msg;

  v_safe_next_round := jsonb_build_object(
    'id', v_next_round.id,
    'question_text', v_next_round.question_text,
    'mode', v_next_round.mode,
    'options', v_next_round.options,
    'starts_at', v_next_round.starts_at,
    'ends_at', v_next_round.ends_at,
    'status', v_next_round.status
  );

  return jsonb_build_object(
    'ok', true,
    'won', true,
    'pointsAwarded', 10,
    'winnerMs', v_winner_ms,
    'message', to_jsonb(v_msg),
    'winnerMessage', to_jsonb(v_winner_msg),
    'nextRound', v_safe_next_round,
    'nextQuestionMessage', to_jsonb(v_next_q_msg),
    'roundNumber', v_round_number,
    'myScore', jsonb_build_object(
      'user_id', v_score.user_id,
      'handle', v_score.handle,
      'points', v_score.points,
      'wins', v_score.wins
    ),
    'serverTime', v_now
  );
end;
$$;

-- RPC 2: Speed Race expire timed-out round and spawn next (atomic)
create or replace function public.arena_expire_round(
  p_slug text,
  p_round_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_now timestamptz := clock_timestamp();
  v_slug text := lower(btrim(coalesce(p_slug, '')));
  v_room public.arena_rooms%rowtype;
  v_profile public.profiles%rowtype;
  v_access_err text;
  v_round public.arena_rounds%rowtype;
  v_has_live boolean := false;
  v_answer_label text;
  v_timeout_msg public.arena_messages%rowtype;
  v_next_seed public.arena_question_bank%rowtype;
  v_next_round public.arena_rounds%rowtype;
  v_next_q_msg public.arena_messages%rowtype;
  v_next_starts_at timestamptz;
  v_next_ends_at timestamptz;
  v_round_number integer;
  v_did_expire boolean := false;
begin
  if v_user_id is null then
    return jsonb_build_object('ok', false, 'status', 401, 'error', 'Unauthorized.');
  end if;

  select * into v_room from public.arena_rooms where slug = v_slug limit 1;
  if not found then
    return jsonb_build_object('ok', false, 'status', 404, 'error', 'Room not found.');
  end if;

  select * into v_profile from public.profiles where id = v_user_id limit 1;
  v_access_err := public._arena_check_access(
    v_room.track_scope,
    v_room.is_pro_only,
    v_profile.study_track,
    v_profile.plan,
    v_profile.plan_renews_at
  );
  if v_access_err is not null then
    return jsonb_build_object('ok', false, 'status', 403, 'error', v_access_err);
  end if;

  -- Lock current live round for this room (if any)
  select * into v_round
  from public.arena_rounds
  where room_id = v_room.id and status = 'live'
  order by starts_at desc
  limit 1
  for update;
  v_has_live := found;

  if v_has_live and v_round.ends_at > v_now then
    select count(*)::integer into v_round_number
    from public.arena_rounds
    where room_id = v_room.id;

    return jsonb_build_object(
      'ok', true,
      'expired', false,
      'nextRound', jsonb_build_object(
        'id', v_round.id,
        'question_text', v_round.question_text,
        'mode', v_round.mode,
        'options', v_round.options,
        'starts_at', v_round.starts_at,
        'ends_at', v_round.ends_at,
        'status', v_round.status
      ),
      'roundNumber', v_round_number,
      'serverTime', v_now
    );
  end if;

  if v_has_live and v_round.ends_at <= v_now then
    v_did_expire := true;
    v_answer_label := public.arena_format_answer(v_round.accepted_answers, v_round.options, v_round.mode);

    update public.arena_rounds
    set status = 'expired'
    where id = v_round.id;

    insert into public.arena_messages (room_id, user_id, handle, body, kind, meta, created_at)
    values (
      v_room.id,
      null,
      'Sability Bot',
      btrim('Time''s up! Answer: ' || v_answer_label || '. ' || coalesce(v_round.explanation, '')),
      'bot_timeout',
      jsonb_build_object(
        'answer', v_answer_label,
        'explanation', coalesce(v_round.explanation, '')
      ),
      v_now
    )
    returning * into v_timeout_msg;
  end if;

  v_next_seed := public._arena_pick_speed_question(v_room.id, v_room.slug, 'type');
  v_next_starts_at := v_now + interval '1 millisecond';
  v_next_ends_at := v_next_starts_at + make_interval(secs => coalesce(v_next_seed.duration_sec, 22));

  insert into public.arena_rounds (
    room_id, question_text, mode, options, accepted_answers, explanation, starts_at, ends_at, status
  )
  values (
    v_room.id,
    v_next_seed.question_text,
    v_next_seed.mode,
    v_next_seed.options,
    v_next_seed.accepted_answers,
    coalesce(v_next_seed.explanation, ''),
    v_next_starts_at,
    v_next_ends_at,
    'live'
  )
  on conflict do nothing
  returning * into v_next_round;

  if not found then
    select * into v_next_round
    from public.arena_rounds
    where room_id = v_room.id and status = 'live'
    limit 1;
  end if;

  select count(*)::integer into v_round_number
  from public.arena_rounds
  where room_id = v_room.id;

  if v_next_round.id is not null and v_did_expire then
    insert into public.arena_messages (room_id, user_id, handle, body, kind, meta, created_at)
    values (
      v_room.id,
      null,
      'Sability Bot',
      v_next_seed.question_text,
      'bot_question',
      jsonb_build_object(
        'round_id', v_next_round.id,
        'mode', v_next_round.mode,
        'options', v_next_round.options,
        'starts_at', v_next_round.starts_at,
        'ends_at', v_next_round.ends_at,
        'round_number', v_round_number
      ),
      v_next_starts_at
    )
    returning * into v_next_q_msg;
  end if;

  return jsonb_build_object(
    'ok', true,
    'expired', v_did_expire,
    'timeoutMessage', case when v_did_expire then to_jsonb(v_timeout_msg) else null end,
    'nextRound', jsonb_build_object(
      'id', v_next_round.id,
      'question_text', v_next_round.question_text,
      'mode', v_next_round.mode,
      'options', v_next_round.options,
      'starts_at', v_next_round.starts_at,
      'ends_at', v_next_round.ends_at,
      'status', v_next_round.status
    ),
    'nextQuestionMessage', case when v_next_q_msg.id is not null then to_jsonb(v_next_q_msg) else null end,
    'roundNumber', v_round_number,
    'serverTime', v_now
  );
end;
$$;

-- RPC 3: Oga Pass Oga atomic action handler (1 DB round trip)
create or replace function public.arena_oga_act(
  p_slug text,
  p_action text,
  p_choice_index integer default null,
  p_text text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_user_id uuid := auth.uid();
  v_now timestamptz := clock_timestamp();
  v_slug text := lower(btrim(coalesce(p_slug, '')));
  v_action text := btrim(coalesce(p_action, ''));
  v_letters text[] := array['A', 'B', 'C', 'D'];
  v_checkpoints integer[] := array[4, 9, 14, 19];
  v_room public.arena_rooms%rowtype;
  v_profile public.profiles%rowtype;
  v_access_err text;
  v_handle text;
  v_text text;
  v_msg public.arena_messages%rowtype;
  v_tmp_msg public.arena_messages%rowtype;
  v_new_messages jsonb := '[]'::jsonb;
  v_session public.arena_oga_sessions%rowtype;
  v_ans public.arena_oga_answers%rowtype;
  v_next_queue public.arena_oga_queue%rowtype;
  v_seed public.arena_question_bank%rowtype;
  v_new_session_id uuid;
  v_expired boolean := false;
  v_should_advance boolean := false;
  v_opts jsonb;
  v_answer_label text;
  v_picked_label text;
  v_correct_idx integer;
  v_next_pts integer;
  v_next_safe integer;
  v_hit_cp boolean;
  v_cp_note text;
  v_used jsonb;
  v_next_used jsonb;
  v_wrong integer[];
  v_elim integer[];
  v_ask_ends_at timestamptz;
  v_ext_q_ends_at timestamptz;
  v_queue_json jsonb;
  v_votes integer[] := array[0, 0, 0, 0];
  v_total_votes integer := 0;
  v_my_vote integer := null;
  v_vote_rec record;
  v_msg_ts timestamptz;
  v_award_user_id uuid;
  v_award_handle text;
  v_award_pts integer;
  v_award_win boolean;
begin
  if v_user_id is null then
    return jsonb_build_object('ok', false, 'status', 401, 'error', 'Unauthorized.');
  end if;

  if v_slug = '' or v_action = '' then
    return jsonb_build_object('ok', false, 'status', 400, 'error', 'Missing slug or action.');
  end if;

  select * into v_room from public.arena_rooms where slug = v_slug limit 1;
  if not found then
    return jsonb_build_object('ok', false, 'status', 404, 'error', 'Arena room not found.');
  end if;

  select * into v_profile from public.profiles where id = v_user_id limit 1;
  v_access_err := public._arena_check_access(
    v_room.track_scope,
    v_room.is_pro_only,
    v_profile.study_track,
    v_profile.plan,
    v_profile.plan_renews_at
  );
  if v_access_err is not null then
    return jsonb_build_object('ok', false, 'status', 403, 'error', v_access_err);
  end if;

  v_handle := case
    when nullif(btrim(coalesce(v_profile.username, '')), '') is not null then '@' || btrim(v_profile.username)
    when nullif(btrim(coalesce(v_profile.preferred_name, '')), '') is not null then btrim(v_profile.preferred_name)
    else 'Scholar'
  end;

  -- Fast chat path (does not lock session row)
  if v_action = 'chat' then
    if exists (
      select 1 from public.arena_messages
      where user_id = v_user_id
        and created_at > v_now - interval '400 milliseconds'
    ) then
      return jsonb_build_object('ok', false, 'status', 429, 'error', 'Easy! Wait a split second before sending again.');
    end if;

    v_text := left(btrim(coalesce(p_text, '')), 140);
    if v_text = '' then
      return jsonb_build_object('ok', false, 'status', 400, 'error', 'Message cannot be empty.');
    end if;

    if v_text ~* '(https?://|www\.|t\.me/|wa\.me/|bit\.ly/)' then
      return jsonb_build_object('ok', false, 'status', 400, 'error', 'Links are not allowed in the arena.');
    end if;

    insert into public.arena_messages (room_id, user_id, handle, body, kind, meta, created_at)
    values (v_room.id, v_user_id, v_handle, v_text, 'oga_chat', '{}'::jsonb, v_now)
    returning * into v_msg;

    return jsonb_build_object('ok', true, 'message', to_jsonb(v_msg), 'serverTime', v_now);
  end if;

  -- Ensure session row exists and lock it exclusively for turn safety
  insert into public.arena_oga_sessions (room_id, status, updated_at)
  values (v_room.id, 'idle', v_now)
  on conflict (room_id) do nothing;

  select * into v_session
  from public.arena_oga_sessions
  where room_id = v_room.id
  for update;

  v_msg_ts := v_now;

  -- Auto-settle expired active turn inside the lock
  if v_session.status = 'active'
     and v_session.player_user_id is not null
     and v_session.question_ends_at is not null
     and v_session.question_ends_at <= v_now then
    v_expired := true;

    select * into v_ans
    from public.arena_oga_answers
    where room_id = v_room.id
    limit 1;

    v_opts := coalesce(v_session.options, '[]'::jsonb);
    v_answer_label := case
      when v_ans.room_id is not null and (v_opts ->> v_ans.correct_index) is not null
        then v_letters[v_ans.correct_index + 1] || '. ' || (v_opts ->> v_ans.correct_index)
      else ''
    end;

    v_award_user_id := v_session.player_user_id;
    v_award_handle := coalesce(v_session.player_handle, 'Player');
    v_award_pts := coalesce(v_session.safe_points, 0);

    if v_award_pts > 0 then
      insert into public.arena_scores (room_id, user_id, handle, points, wins, updated_at)
      values (v_room.id, v_award_user_id, v_award_handle, v_award_pts, 0, v_now)
      on conflict (room_id, user_id) do update set
        handle = excluded.handle,
        points = public.arena_scores.points + v_award_pts,
        updated_at = v_now;

      update public.profiles
      set xp = coalesce(xp, 0) + v_award_pts,
          updated_at = v_now
      where id = v_award_user_id;
    end if;

    insert into public.arena_messages (room_id, user_id, handle, body, kind, meta, created_at)
    values (
      v_room.id,
      null,
      'Oga Bot',
      'Time''s up! '
        || case when v_answer_label <> '' then 'Answer was ' || v_answer_label || '. ' else '' end
        || v_award_handle || ' drops to safe score: ' || v_award_pts || ' pts.'
        || case when coalesce(v_ans.explanation, '') <> '' then ' ' || v_ans.explanation else '' end,
      'oga_bot',
      '{}'::jsonb,
      v_msg_ts
    )
    returning * into v_tmp_msg;
    v_new_messages := v_new_messages || jsonb_build_array(to_jsonb(v_tmp_msg));
    v_msg_ts := v_msg_ts + interval '1 millisecond';
    v_should_advance := true;
  end if;

  if not v_expired then
    if v_action = 'settle_timeout' then
      -- Active turn not expired yet, just return state
      null;

    elsif v_action = 'join_queue' then
      if v_session.status = 'active' and v_session.player_user_id = v_user_id then
        null;
      elsif v_session.status <> 'active' or v_session.player_user_id is null then
        v_new_session_id := gen_random_uuid();
        insert into public.arena_messages (room_id, user_id, handle, body, kind, meta, created_at)
        values (
          v_room.id,
          null,
          'Oga Bot',
          v_handle || ' steps up! 20 questions, checkpoints at Q4, Q9, Q14, and Q19. Let''s go!',
          'oga_bot',
          '{}'::jsonb,
          v_msg_ts
        )
        returning * into v_tmp_msg;
        v_new_messages := v_new_messages || jsonb_build_array(to_jsonb(v_tmp_msg));
        v_msg_ts := v_msg_ts + interval '1 millisecond';

        v_seed := public._arena_pick_oga_question(v_room.slug, 1, '[]'::jsonb);
        v_correct_idx := case upper(btrim(coalesce(v_seed.accepted_answers ->> 0, 'A')))
          when 'A' then 0 when 'B' then 1 when 'C' then 2 when 'D' then 3 else 0
        end;

        update public.arena_oga_sessions
        set session_id = v_new_session_id,
            player_user_id = v_user_id,
            player_handle = v_handle,
            q_index = 1,
            points = 0,
            safe_points = 0,
            question_text = v_seed.question_text,
            question_image_url = v_seed.question_image_url,
            options = coalesce(v_seed.options, '["A","B","C","D"]'::jsonb),
            eliminated_indices = '[]'::jsonb,
            lifeline_5050_used = false,
            lifeline_ask_used = false,
            ask_ends_at = null,
            question_ends_at = v_now + interval '20 seconds',
            status = 'active',
            used_questions = jsonb_build_array(v_seed.question_text),
            updated_at = v_now
        where room_id = v_room.id
        returning * into v_session;

        insert into public.arena_oga_answers (room_id, session_id, q_index, correct_index, explanation)
        values (v_room.id, v_new_session_id, 1, v_correct_idx, coalesce(v_seed.explanation, ''))
        on conflict (room_id) do update set
          session_id = excluded.session_id,
          q_index = excluded.q_index,
          correct_index = excluded.correct_index,
          explanation = excluded.explanation;

        insert into public.arena_messages (room_id, user_id, handle, body, kind, meta, created_at)
        values (
          v_room.id,
          null,
          'Oga Bot',
          v_seed.question_text,
          'oga_question',
          jsonb_build_object(
            'session_id', v_new_session_id,
            'q_index', 1,
            'options', coalesce(v_seed.options, '["A","B","C","D"]'::jsonb),
            'image_url', v_seed.question_image_url
          ),
          v_msg_ts
        )
        returning * into v_tmp_msg;
        v_new_messages := v_new_messages || jsonb_build_array(to_jsonb(v_tmp_msg));
      else
        insert into public.arena_oga_queue (room_id, user_id, handle)
        values (v_room.id, v_user_id, v_handle)
        on conflict (room_id, user_id) do update set handle = excluded.handle;
      end if;

    elsif v_action = 'leave_queue' then
      delete from public.arena_oga_queue
      where room_id = v_room.id and user_id = v_user_id;

    elsif v_action = 'vote' then
      if p_choice_index is null
         or p_choice_index < 0
         or p_choice_index > 3
         or v_session.status <> 'active'
         or v_session.player_user_id = v_user_id
         or v_session.ask_ends_at is null
         or v_session.ask_ends_at < v_now then
        return jsonb_build_object('ok', false, 'status', 400, 'error', 'Voting is not open right now.');
      end if;

      if coalesce(v_session.eliminated_indices, '[]'::jsonb) @> to_jsonb(p_choice_index) then
        return jsonb_build_object('ok', false, 'status', 400, 'error', 'That option was eliminated.');
      end if;

      insert into public.arena_oga_votes (session_id, q_index, user_id, choice_index)
      values (v_session.session_id, v_session.q_index, v_user_id, p_choice_index)
      on conflict (session_id, q_index, user_id) do update set
        choice_index = excluded.choice_index,
        created_at = v_now;

    elsif v_action in ('walk', 'lifeline_5050', 'lifeline_ask', 'answer') then
      -- Active player only
      if v_session.status <> 'active' or v_session.player_user_id <> v_user_id then
        return jsonb_build_object('ok', false, 'status', 403, 'error', 'It is not your turn right now.');
      end if;

      if v_action = 'walk' then
        v_award_pts := coalesce(v_session.points, 0);
        if v_award_pts > 0 then
          insert into public.arena_scores (room_id, user_id, handle, points, wins, updated_at)
          values (v_room.id, v_user_id, v_handle, v_award_pts, 0, v_now)
          on conflict (room_id, user_id) do update set
            handle = excluded.handle,
            points = public.arena_scores.points + v_award_pts,
            updated_at = v_now;

          update public.profiles
          set xp = coalesce(xp, 0) + v_award_pts,
              updated_at = v_now
          where id = v_user_id;
        end if;

        insert into public.arena_messages (room_id, user_id, handle, body, kind, meta, created_at)
        values (
          v_room.id,
          null,
          'Oga Bot',
          v_handle || ' chose to Walk with ' || v_award_pts || ' pts! Smart move.',
          'oga_bot',
          '{}'::jsonb,
          v_msg_ts
        )
        returning * into v_tmp_msg;
        v_new_messages := v_new_messages || jsonb_build_array(to_jsonb(v_tmp_msg));
        v_msg_ts := v_msg_ts + interval '1 millisecond';
        v_should_advance := true;

      elsif v_action = 'lifeline_5050' then
        if v_session.lifeline_5050_used then
          return jsonb_build_object('ok', false, 'status', 400, 'error', '50:50 already used.');
        end if;

        select * into v_ans from public.arena_oga_answers where room_id = v_room.id limit 1;
        if not found then
          return jsonb_build_object('ok', false, 'status', 400, 'error', 'No active question.');
        end if;

        select array_agg(x order by x) into v_elim
        from (
          select i as x
          from generate_series(0, 3) as i
          where i <> v_ans.correct_index
          order by random()
          limit 2
        ) sub;

        update public.arena_oga_sessions
        set eliminated_indices = to_jsonb(v_elim),
            lifeline_5050_used = true,
            updated_at = v_now
        where room_id = v_room.id
        returning * into v_session;

        insert into public.arena_messages (room_id, user_id, handle, body, kind, meta, created_at)
        values (
          v_room.id,
          null,
          'Oga Bot',
          v_handle || ' used 50:50! Options ' || v_letters[v_elim[1] + 1] || ' and ' || v_letters[v_elim[2] + 1] || ' are gone.',
          'oga_bot',
          '{}'::jsonb,
          v_msg_ts
        )
        returning * into v_tmp_msg;
        v_new_messages := v_new_messages || jsonb_build_array(to_jsonb(v_tmp_msg));

      elsif v_action = 'lifeline_ask' then
        if v_session.lifeline_ask_used then
          return jsonb_build_object('ok', false, 'status', 400, 'error', 'Ask the room already used.');
        end if;

        v_ask_ends_at := v_now + interval '15 seconds';
        v_ext_q_ends_at := greatest(coalesce(v_session.question_ends_at, v_now), v_now + interval '23 seconds');

        update public.arena_oga_sessions
        set lifeline_ask_used = true,
            ask_ends_at = v_ask_ends_at,
            question_ends_at = v_ext_q_ends_at,
            updated_at = v_now
        where room_id = v_room.id
        returning * into v_session;

        insert into public.arena_messages (room_id, user_id, handle, body, kind, meta, created_at)
        values (
          v_room.id,
          null,
          'Oga Bot',
          v_handle || ' asked the room! Watchers have 15s to vote A, B, C, or D.',
          'oga_bot',
          '{}'::jsonb,
          v_msg_ts
        )
        returning * into v_tmp_msg;
        v_new_messages := v_new_messages || jsonb_build_array(to_jsonb(v_tmp_msg));

      elsif v_action = 'answer' then
        if p_choice_index is null or p_choice_index < 0 or p_choice_index > 3 then
          return jsonb_build_object('ok', false, 'status', 400, 'error', 'Pick A, B, C, or D.');
        end if;

        if coalesce(v_session.eliminated_indices, '[]'::jsonb) @> to_jsonb(p_choice_index) then
          return jsonb_build_object('ok', false, 'status', 400, 'error', 'That option was eliminated.');
        end if;

        select * into v_ans
        from public.arena_oga_answers
        where room_id = v_room.id
          and session_id = v_session.session_id
          and q_index = v_session.q_index
        limit 1;

        if not found then
          return jsonb_build_object('ok', false, 'status', 409, 'error', 'Question already closed.');
        end if;

        v_opts := coalesce(v_session.options, '[]'::jsonb);
        v_picked_label := btrim(v_letters[p_choice_index + 1] || '. ' || coalesce(v_opts ->> p_choice_index, ''));
        v_answer_label := btrim(v_letters[v_ans.correct_index + 1] || '. ' || coalesce(v_opts ->> v_ans.correct_index, ''));

        -- Save player's answer bubble first
        insert into public.arena_messages (room_id, user_id, handle, body, kind, meta, created_at)
        values (
          v_room.id,
          v_user_id,
          v_handle,
          v_picked_label,
          'oga_answer',
          jsonb_build_object(
            'session_id', v_session.session_id,
            'q_index', v_session.q_index,
            'choice_index', p_choice_index
          ),
          v_msg_ts
        )
        returning * into v_tmp_msg;
        v_new_messages := v_new_messages || jsonb_build_array(to_jsonb(v_tmp_msg));
        v_msg_ts := v_msg_ts + interval '1 millisecond';

        if p_choice_index = v_ans.correct_index then
          v_next_pts := coalesce(v_session.points, 0) + 10;
          v_hit_cp := (v_session.q_index = any(v_checkpoints));
          v_next_safe := case when v_hit_cp then v_next_pts else coalesce(v_session.safe_points, 0) end;

          if v_session.q_index >= 20 then
            v_award_win := true;
            insert into public.arena_scores (room_id, user_id, handle, points, wins, updated_at)
            values (v_room.id, v_user_id, v_handle, v_next_pts, 1, v_now)
            on conflict (room_id, user_id) do update set
              handle = excluded.handle,
              points = public.arena_scores.points + v_next_pts,
              wins = public.arena_scores.wins + 1,
              updated_at = v_now;

            update public.profiles
            set xp = coalesce(xp, 0) + v_next_pts,
                updated_at = v_now
            where id = v_user_id;

            insert into public.arena_messages (room_id, user_id, handle, body, kind, meta, created_at)
            values (
              v_room.id,
              null,
              'Oga Bot',
              btrim('OGA! ' || v_handle || ' cleared all 20 questions and finished with ' || v_next_pts || ' pts! ' || coalesce(v_ans.explanation, '')),
              'oga_bot',
              '{}'::jsonb,
              v_msg_ts
            )
            returning * into v_tmp_msg;
            v_new_messages := v_new_messages || jsonb_build_array(to_jsonb(v_tmp_msg));
            v_msg_ts := v_msg_ts + interval '1 millisecond';
            v_should_advance := true;
          else
            v_cp_note := case
              when v_hit_cp then ' Checkpoint locked! Safe score is now ' || v_next_safe || ' pts.'
              else ''
            end;

            insert into public.arena_messages (room_id, user_id, handle, body, kind, meta, created_at)
            values (
              v_room.id,
              null,
              'Oga Bot',
              'Correct! ' || v_handle || ' now has ' || v_next_pts || ' points.' || v_cp_note,
              'oga_bot',
              '{}'::jsonb,
              v_msg_ts
            )
            returning * into v_tmp_msg;
            v_new_messages := v_new_messages || jsonb_build_array(to_jsonb(v_tmp_msg));
            v_msg_ts := v_msg_ts + interval '1 millisecond';

            v_used := coalesce(v_session.used_questions, '[]'::jsonb);
            v_seed := public._arena_pick_oga_question(v_room.slug, v_session.q_index + 1, v_used);
            v_correct_idx := case upper(btrim(coalesce(v_seed.accepted_answers ->> 0, 'A')))
              when 'A' then 0 when 'B' then 1 when 'C' then 2 when 'D' then 3 else 0
            end;

            select coalesce(jsonb_agg(val), '[]'::jsonb) into v_next_used
            from (
              select val
              from (
                select elem as val, ord
                from jsonb_array_elements(v_used) with ordinality as t(elem, ord)
                order by ord desc
                limit 39
              ) tail
              order by ord asc
            ) ordered;
            v_next_used := coalesce(v_next_used, '[]'::jsonb) || jsonb_build_array(v_seed.question_text);

            update public.arena_oga_sessions
            set q_index = v_session.q_index + 1,
                points = v_next_pts,
                safe_points = v_next_safe,
                question_text = v_seed.question_text,
                question_image_url = v_seed.question_image_url,
                options = coalesce(v_seed.options, '["A","B","C","D"]'::jsonb),
                eliminated_indices = '[]'::jsonb,
                ask_ends_at = null,
                question_ends_at = v_now + interval '20 seconds',
                status = 'active',
                used_questions = v_next_used,
                updated_at = v_now
            where room_id = v_room.id
            returning * into v_session;

            insert into public.arena_oga_answers (room_id, session_id, q_index, correct_index, explanation)
            values (v_room.id, v_session.session_id, v_session.q_index, v_correct_idx, coalesce(v_seed.explanation, ''))
            on conflict (room_id) do update set
              session_id = excluded.session_id,
              q_index = excluded.q_index,
              correct_index = excluded.correct_index,
              explanation = excluded.explanation;

            insert into public.arena_messages (room_id, user_id, handle, body, kind, meta, created_at)
            values (
              v_room.id,
              null,
              'Oga Bot',
              v_seed.question_text,
              'oga_question',
              jsonb_build_object(
                'session_id', v_session.session_id,
                'q_index', v_session.q_index,
                'options', coalesce(v_seed.options, '["A","B","C","D"]'::jsonb),
                'image_url', v_seed.question_image_url
              ),
              v_msg_ts
            )
            returning * into v_tmp_msg;
            v_new_messages := v_new_messages || jsonb_build_array(to_jsonb(v_tmp_msg));
          end if;
        else
          -- Wrong answer: award safe_points and advance queue
          v_award_pts := coalesce(v_session.safe_points, 0);
          if v_award_pts > 0 then
            insert into public.arena_scores (room_id, user_id, handle, points, wins, updated_at)
            values (v_room.id, v_user_id, v_handle, v_award_pts, 0, v_now)
            on conflict (room_id, user_id) do update set
              handle = excluded.handle,
              points = public.arena_scores.points + v_award_pts,
              updated_at = v_now;

            update public.profiles
            set xp = coalesce(xp, 0) + v_award_pts,
                updated_at = v_now
            where id = v_user_id;
          end if;

          insert into public.arena_messages (room_id, user_id, handle, body, kind, meta, created_at)
          values (
            v_room.id,
            null,
            'Oga Bot',
            'Wrong! ' || v_handle || ' picked ' || v_letters[p_choice_index + 1]
              || '. Answer was ' || v_answer_label
              || '. Drops to safe score: ' || v_award_pts || ' pts.'
              || case when coalesce(v_ans.explanation, '') <> '' then ' ' || v_ans.explanation else '' end,
            'oga_bot',
            '{}'::jsonb,
            v_msg_ts
          )
          returning * into v_tmp_msg;
          v_new_messages := v_new_messages || jsonb_build_array(to_jsonb(v_tmp_msg));
          v_msg_ts := v_msg_ts + interval '1 millisecond';
          v_should_advance := true;
        end if;
      end if;
    else
      return jsonb_build_object('ok', false, 'status', 400, 'error', 'Unknown action.');
    end if;
  end if;

  -- Advance queue if current turn ended (timeout / walk / wrong / cleared Q20)
  if v_should_advance then
    select * into v_next_queue
    from public.arena_oga_queue
    where room_id = v_room.id
    order by joined_at asc
    limit 1;

    if not found then
      delete from public.arena_oga_answers where room_id = v_room.id;
      update public.arena_oga_sessions
      set player_user_id = null,
          player_handle = null,
          q_index = 0,
          points = 0,
          safe_points = 0,
          question_text = null,
          question_image_url = null,
          options = null,
          eliminated_indices = '[]'::jsonb,
          lifeline_5050_used = false,
          lifeline_ask_used = false,
          ask_ends_at = null,
          question_ends_at = null,
          status = 'idle',
          used_questions = '[]'::jsonb,
          updated_at = v_now
      where room_id = v_room.id
      returning * into v_session;
    else
      delete from public.arena_oga_queue where id = v_next_queue.id;
      v_new_session_id := gen_random_uuid();

      insert into public.arena_messages (room_id, user_id, handle, body, kind, meta, created_at)
      values (
        v_room.id,
        null,
        'Oga Bot',
        v_next_queue.handle || ' steps up! 20 questions, checkpoints at Q4, Q9, Q14, and Q19. Let''s go!',
        'oga_bot',
        '{}'::jsonb,
        v_msg_ts
      )
      returning * into v_tmp_msg;
      v_new_messages := v_new_messages || jsonb_build_array(to_jsonb(v_tmp_msg));
      v_msg_ts := v_msg_ts + interval '1 millisecond';

      v_seed := public._arena_pick_oga_question(v_room.slug, 1, '[]'::jsonb);
      v_correct_idx := case upper(btrim(coalesce(v_seed.accepted_answers ->> 0, 'A')))
        when 'A' then 0 when 'B' then 1 when 'C' then 2 when 'D' then 3 else 0
      end;

      update public.arena_oga_sessions
      set session_id = v_new_session_id,
          player_user_id = v_next_queue.user_id,
          player_handle = v_next_queue.handle,
          q_index = 1,
          points = 0,
          safe_points = 0,
          question_text = v_seed.question_text,
          question_image_url = v_seed.question_image_url,
          options = coalesce(v_seed.options, '["A","B","C","D"]'::jsonb),
          eliminated_indices = '[]'::jsonb,
          lifeline_5050_used = false,
          lifeline_ask_used = false,
          ask_ends_at = null,
          question_ends_at = v_now + interval '20 seconds',
          status = 'active',
          used_questions = jsonb_build_array(v_seed.question_text),
          updated_at = v_now
      where room_id = v_room.id
      returning * into v_session;

      insert into public.arena_oga_answers (room_id, session_id, q_index, correct_index, explanation)
      values (v_room.id, v_new_session_id, 1, v_correct_idx, coalesce(v_seed.explanation, ''))
      on conflict (room_id) do update set
        session_id = excluded.session_id,
        q_index = excluded.q_index,
        correct_index = excluded.correct_index,
        explanation = excluded.explanation;

      insert into public.arena_messages (room_id, user_id, handle, body, kind, meta, created_at)
      values (
        v_room.id,
        null,
        'Oga Bot',
        v_seed.question_text,
        'oga_question',
        jsonb_build_object(
          'session_id', v_new_session_id,
          'q_index', 1,
          'options', coalesce(v_seed.options, '["A","B","C","D"]'::jsonb),
          'image_url', v_seed.question_image_url
        ),
        v_msg_ts
      )
      returning * into v_tmp_msg;
      v_new_messages := v_new_messages || jsonb_build_array(to_jsonb(v_tmp_msg));
    end if;
  end if;

  -- Current queue and votes summary (small indexed lookups inside same tx)
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', q.id,
        'user_id', q.user_id,
        'handle', q.handle,
        'joined_at', q.joined_at
      ) order by q.joined_at asc
    ),
    '[]'::jsonb
  )
  into v_queue_json
  from public.arena_oga_queue q
  where q.room_id = v_room.id;

  if v_session.status = 'active' and v_session.session_id is not null then
    for v_vote_rec in
      select user_id, choice_index
      from public.arena_oga_votes
      where session_id = v_session.session_id and q_index = v_session.q_index
    loop
      if v_vote_rec.choice_index between 0 and 3 then
        v_votes[v_vote_rec.choice_index + 1] := v_votes[v_vote_rec.choice_index + 1] + 1;
        v_total_votes := v_total_votes + 1;
      end if;
      if v_vote_rec.user_id = v_user_id then
        v_my_vote := v_vote_rec.choice_index;
      end if;
    end loop;
  end if;

  return jsonb_build_object(
    'ok', true,
    'expired', v_expired,
    'session', to_jsonb(v_session),
    'newMessages', v_new_messages,
    'queue', v_queue_json,
    'votes', to_jsonb(v_votes),
    'totalVotes', v_total_votes,
    'myVote', v_my_vote,
    'serverTime', v_now
  );
end;
$$;

-- Strict least-privilege grants
revoke all on function public.arena_normalize_guess(text) from public;
grant execute on function public.arena_normalize_guess(text) to authenticated, service_role;

revoke all on function public.arena_is_guess_correct(text, jsonb, text) from public;
grant execute on function public.arena_is_guess_correct(text, jsonb, text) to authenticated, service_role;

revoke all on function public.arena_format_answer(jsonb, jsonb, text) from public;
grant execute on function public.arena_format_answer(jsonb, jsonb, text) to authenticated, service_role;

revoke all on function public._arena_pick_speed_question(uuid, text, text) from public, anon, authenticated;
grant execute on function public._arena_pick_speed_question(uuid, text, text) to service_role;

revoke all on function public._arena_pick_oga_question(text, integer, jsonb) from public, anon, authenticated;
grant execute on function public._arena_pick_oga_question(text, integer, jsonb) to service_role;

revoke all on function public._arena_check_access(text, boolean, text, text, timestamptz) from public, anon, authenticated;
grant execute on function public._arena_check_access(text, boolean, text, text, timestamptz) to service_role;

revoke all on function public.arena_submit_guess(text, uuid, text) from public, anon;
grant execute on function public.arena_submit_guess(text, uuid, text) to authenticated, service_role;

revoke all on function public.arena_expire_round(text, uuid) from public, anon;
grant execute on function public.arena_expire_round(text, uuid) to authenticated, service_role;

revoke all on function public.arena_oga_act(text, text, integer, text) from public, anon;
grant execute on function public.arena_oga_act(text, text, integer, text) to authenticated, service_role;
