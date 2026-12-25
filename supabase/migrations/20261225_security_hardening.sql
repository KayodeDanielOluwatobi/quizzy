-- Non-destructive security hardening migration
-- 1. Lock client-side mutations on profiles progression columns (xp, streaks, daily counts)
-- 2. Add server-verified attempt/XP/streak RPCs (record_verified_attempt, sync_expired_streak)
-- 3. Add server-verified Solo Arena sessions and RPCs (no answer leakage, single cashout)
-- 4. Add database-backed atomic rate limiter (api_rate_limits, check_rate_limit)
-- 5. Fix RLS tautology, scope arena room reads, drop study_overviews client insert, tighten grants

-- =========================================================================
-- 1. Protect profiles progression and billing columns from direct client writes
-- =========================================================================
create or replace function public.prevent_client_plan_mutation()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user in ('authenticated', 'anon') then
    if tg_op = 'INSERT' then
      new.plan := 'free';
      new.plan_renews_at := null;
      new.xp := 0;
      new.streak_count := 0;
      new.longest_streak := 0;
      new.daily_questions_count := 0;
      new.last_study_date := null;
    elsif tg_op = 'UPDATE' then
      new.plan := old.plan;
      new.plan_renews_at := old.plan_renews_at;
      new.xp := old.xp;
      new.streak_count := old.streak_count;
      new.longest_streak := old.longest_streak;
      new.daily_questions_count := old.daily_questions_count;
      new.last_study_date := old.last_study_date;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_client_plan_mutation on public.profiles;
create trigger trg_prevent_client_plan_mutation
  before insert or update on public.profiles
  for each row execute function public.prevent_client_plan_mutation();

-- =========================================================================
-- 2. Server-verified quiz attempts, XP, and streaks
-- =========================================================================
alter table public.question_attempts
  add column if not exists submission_key text;

create unique index if not exists idx_question_attempts_user_subkey
  on public.question_attempts (user_id, submission_key)
  where submission_key is not null;

create index if not exists idx_question_attempts_user_q_recent
  on public.question_attempts (user_id, course_code, section_title, question_index, created_at desc);

create or replace function public._normalize_german_text(p_input text)
returns text
language plpgsql
immutable
set search_path = public
as $$
declare
  v_text text := lower(coalesce(p_input, ''));
begin
  v_text := replace(v_text, '&', ' and ');
  v_text := regexp_replace(v_text, '[^a-z0-9\s+/<>=]', ' ', 'g');
  v_text := regexp_replace(v_text, '\s+', ' ', 'g');
  v_text := btrim(v_text);
  v_text := regexp_replace(v_text, '^(a|an|the)\s+', '', 'i');
  return v_text;
end;
$$;

create or replace function public.record_verified_attempt(
  p_course_code text,
  p_section_title text,
  p_question_index integer,
  p_selected_answer jsonb,
  p_time_spent_ms integer default 0,
  p_submission_key text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_user_id uuid := auth.uid();
  v_subkey text := nullif(btrim(coalesce(p_submission_key, '')), '');
  v_questions jsonb;
  v_q jsonb;
  v_q_type text;
  v_is_correct boolean := false;
  v_earned numeric := 0;
  v_opts jsonb;
  v_corr_json jsonb;
  v_total_stmts integer := 0;
  v_corr_stmts integer := 0;
  v_raw numeric := 0;
  v_pt numeric := 0;
  v_i integer;
  v_picked text;
  v_right text;
  v_norm_user text;
  v_compact_user text;
  v_cand text;
  v_norm_cand text;
  v_compact_cand text;
  v_has_digits_ops boolean;
  v_max_len integer;
  v_dist integer;
  v_candidates jsonb;
  v_profile public.profiles%rowtype;
  v_today date := (now() at time zone 'Africa/Lagos')::date;
  v_yesterday date := ((now() at time zone 'Africa/Lagos')::date - 1);
  v_is_same_day boolean;
  v_was_yesterday boolean;
  v_next_daily integer;
  v_next_streak integer;
  v_next_longest integer;
  v_xp_gain integer;
  v_next_xp integer;
  v_safe_time integer := greatest(0, least(coalesce(p_time_spent_ms, 0), 3600000));
begin
  if v_user_id is null then
    return jsonb_build_object('ok', false, 'status', 401, 'error', 'Unauthorized.');
  end if;

  if p_question_index is null or p_question_index < 0 then
    return jsonb_build_object('ok', false, 'status', 400, 'error', 'Invalid question index.');
  end if;

  if v_subkey is not null then
    v_subkey := left(v_subkey, 120);
    if exists (
      select 1
      from public.question_attempts
      where user_id = v_user_id and submission_key = v_subkey
    ) then
      return jsonb_build_object('ok', false, 'status', 409, 'error', 'Duplicate submission rejected.');
    end if;
  end if;

  -- Lock profile row first to serialize concurrent rapid attempts per user
  select *
    into v_profile
  from public.profiles
  where id = v_user_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'status', 404, 'error', 'Profile not found.');
  end if;

  if exists (
    select 1
    from public.question_attempts
    where user_id = v_user_id
      and course_code = p_course_code
      and section_title = p_section_title
      and question_index = p_question_index
      and created_at > now() - interval '15 seconds'
  ) then
    return jsonb_build_object('ok', false, 'status', 429, 'error', 'Please wait before re-submitting this question.');
  end if;

  select cs.questions
    into v_questions
  from public.course_sections cs
  where cs.course_code = p_course_code
    and cs.section_title = p_section_title
  limit 1;

  if v_questions is null or jsonb_typeof(v_questions) <> 'array' then
    return jsonb_build_object('ok', false, 'status', 404, 'error', 'Question section not found.');
  end if;

  if p_question_index >= jsonb_array_length(v_questions) then
    return jsonb_build_object('ok', false, 'status', 404, 'error', 'Question not found.');
  end if;

  v_q := v_questions -> p_question_index;
  v_q_type := coalesce(v_q ->> 'type', 'mcq');

  if v_q_type = 'mtf' then
    v_opts := coalesce(v_q -> 'options', '[]'::jsonb);
    v_corr_json := coalesce(v_q -> 'correct', '[]'::jsonb);
    v_total_stmts := case when jsonb_typeof(v_opts) = 'array' then jsonb_array_length(v_opts) else 0 end;
    if v_total_stmts <= 0 or jsonb_typeof(v_corr_json) <> 'array' then
      return jsonb_build_object('ok', false, 'status', 500, 'error', 'Invalid MTF question definition.');
    end if;
    if p_selected_answer is null or jsonb_typeof(p_selected_answer) <> 'object' then
      return jsonb_build_object('ok', false, 'status', 400, 'error', 'Missing MTF answer map.');
    end if;

    v_pt := 1.0 / v_total_stmts;
    for v_i in 0..(jsonb_array_length(v_corr_json) - 1) loop
      v_right := upper(btrim(coalesce(v_corr_json ->> v_i, '')));
      v_picked := upper(btrim(coalesce(p_selected_answer ->> v_i::text, '')));
      if v_picked <> '' then
        if v_picked = v_right then
          v_corr_stmts := v_corr_stmts + 1;
          v_raw := v_raw + v_pt;
        else
          v_raw := v_raw - v_pt;
        end if;
      end if;
    end loop;

    v_earned := greatest(0, round(v_raw, 2));
    v_is_correct := (v_corr_stmts = v_total_stmts);

  elsif v_q_type = 'german' then
    if p_selected_answer is null or jsonb_typeof(p_selected_answer) <> 'string' then
      return jsonb_build_object('ok', false, 'status', 400, 'error', 'Missing typed answer.');
    end if;

    v_norm_user := public._normalize_german_text(p_selected_answer #>> '{}');
    if v_norm_user = '' then
      return jsonb_build_object('ok', false, 'status', 400, 'error', 'Answer cannot be empty.');
    end if;
    v_compact_user := replace(v_norm_user, ' ', '');

    v_candidates := jsonb_build_array(coalesce(v_q ->> 'correct', ''));
    if jsonb_typeof(v_q -> 'acceptedAnswers') = 'array' then
      v_candidates := v_candidates || (v_q -> 'acceptedAnswers');
    end if;

    for v_cand in select jsonb_array_elements_text(v_candidates) loop
      v_norm_cand := public._normalize_german_text(v_cand);
      continue when v_norm_cand = '';
      v_compact_cand := replace(v_norm_cand, ' ', '');

      if v_norm_user = v_norm_cand or v_compact_user = v_compact_cand then
        v_is_correct := true;
        exit;
      end if;

      v_has_digits_ops := (v_norm_cand ~ '[0-9+/<>=]' or v_norm_user ~ '[0-9+/<>=]');
      if not v_has_digits_ops then
        v_max_len := greatest(char_length(v_norm_user), char_length(v_norm_cand));
        if v_max_len between 5 and 8 then
          v_dist := extensions.levenshtein(left(v_norm_user, 255), left(v_norm_cand, 255));
          if v_dist <= 1 then
            v_is_correct := true;
            exit;
          end if;
        elsif v_max_len >= 9 then
          v_dist := extensions.levenshtein(left(v_norm_user, 255), left(v_norm_cand, 255));
          if v_dist <= 2 then
            v_is_correct := true;
            exit;
          end if;
        end if;
      end if;
    end loop;

    v_earned := case when v_is_correct then 1 else 0 end;

  else
    -- Standard MCQ
    if p_selected_answer is null or jsonb_typeof(p_selected_answer) <> 'string' then
      return jsonb_build_object('ok', false, 'status', 400, 'error', 'Missing selected option.');
    end if;
    v_picked := p_selected_answer #>> '{}';
    v_right := coalesce(v_q ->> 'correct', '');
    v_is_correct := (v_picked = v_right);
    v_earned := case when v_is_correct then 1 else 0 end;
  end if;

  begin
    insert into public.question_attempts (
      user_id,
      course_code,
      section_title,
      question_index,
      is_correct,
      earned_score,
      time_spent_ms,
      submission_key
    ) values (
      v_user_id,
      p_course_code,
      p_section_title,
      p_question_index,
      v_is_correct,
      v_earned,
      v_safe_time,
      v_subkey
    );
  exception when unique_violation then
    return jsonb_build_object('ok', false, 'status', 409, 'error', 'Duplicate submission rejected.');
  end;

  v_is_same_day := coalesce(v_profile.last_study_date = v_today, false);
  v_was_yesterday := coalesce(v_profile.last_study_date = v_yesterday, false);
  v_next_daily := case when v_is_same_day then coalesce(v_profile.daily_questions_count, 0) + 1 else 1 end;
  v_next_streak := case
    when v_is_same_day then greatest(1, coalesce(v_profile.streak_count, 0))
    when v_was_yesterday then coalesce(v_profile.streak_count, 0) + 1
    else 1
  end;
  v_next_longest := greatest(coalesce(v_profile.longest_streak, 0), v_next_streak);
  v_xp_gain := case when v_is_correct then 10 else 3 end;
  v_next_xp := coalesce(v_profile.xp, 0) + v_xp_gain;

  update public.profiles
  set xp = v_next_xp,
      daily_questions_count = v_next_daily,
      streak_count = v_next_streak,
      longest_streak = v_next_longest,
      last_study_date = v_today,
      updated_at = now()
  where id = v_user_id;

  return jsonb_build_object(
    'ok', true,
    'isCorrect', v_is_correct,
    'earnedScore', v_earned,
    'xpGain', v_xp_gain,
    'streakContinued', (not v_is_same_day),
    'profile', jsonb_build_object(
      'xp', v_next_xp,
      'daily_questions_count', v_next_daily,
      'streak_count', v_next_streak,
      'longest_streak', v_next_longest,
      'last_study_date', v_today::text
    )
  );
end;
$$;

create or replace function public.sync_expired_streak()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_today date := (now() at time zone 'Africa/Lagos')::date;
  v_yesterday date := ((now() at time zone 'Africa/Lagos')::date - 1);
  v_profile public.profiles%rowtype;
begin
  if v_user_id is null then
    return jsonb_build_object('ok', false, 'status', 401, 'error', 'Unauthorized.');
  end if;

  select *
    into v_profile
  from public.profiles
  where id = v_user_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'status', 404, 'error', 'Profile not found.');
  end if;

  if (v_profile.last_study_date is null or v_profile.last_study_date < v_yesterday)
     and coalesce(v_profile.streak_count, 0) > 0 then
    update public.profiles
    set streak_count = 0,
        updated_at = now()
    where id = v_user_id;

    return jsonb_build_object(
      'ok', true,
      'streak_count', 0,
      'daily_questions_count', 0,
      'last_study_date', v_profile.last_study_date
    );
  end if;

  return jsonb_build_object(
    'ok', true,
    'streak_count', coalesce(v_profile.streak_count, 0),
    'daily_questions_count', case when v_profile.last_study_date = v_today then coalesce(v_profile.daily_questions_count, 0) else 0 end,
    'last_study_date', v_profile.last_study_date
  );
end;
$$;

-- =========================================================================
-- 3. Access helper functions (avoid RLS recursion & enforce track/pro)
-- =========================================================================
create or replace function public._user_can_access_arena_room(p_room_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.arena_rooms r
    join public.profiles p on p.id = auth.uid()
    where r.id = p_room_id
      and (
        r.track_scope is null
        or r.track_scope = 'all'
        or r.track_scope = coalesce(p.study_track, 'university')
      )
      and (
        not coalesce(r.is_pro_only, false)
        or (
          p.plan = 'premium'
          and (p.plan_renews_at is null or p.plan_renews_at > now())
        )
      )
  );
$$;

create or replace function public._user_in_squad(p_squad_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.streak_squad_members m
    where m.squad_id = p_squad_id
      and m.user_id = auth.uid()
  );
$$;

-- =========================================================================
-- 4. Server-verified Solo Arena sessions & RPCs
-- =========================================================================
create table if not exists public.arena_solo_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  room_slug text not null,
  room_name text not null,
  status text not null default 'playing' check (status in ('playing', 'missed', 'finished')),
  q_index integer not null default 1,
  checkpoint integer not null default 0,
  best_question integer not null default 0,
  points integer not null default 0,
  current_question_id bigint references public.arena_question_bank(id),
  current_correct_index integer,
  question_ends_at timestamptz,
  used_question_ids jsonb not null default '[]'::jsonb,
  xp_banked boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_arena_solo_sessions_user
  on public.arena_solo_sessions (user_id, created_at desc);

alter table public.arena_solo_sessions enable row level security;

create or replace function public._arena_solo_pick_question(
  p_room_slug text,
  p_used jsonb
)
returns public.arena_question_bank
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.arena_question_bank%rowtype;
  v_used_ids bigint[] := array[]::bigint[];
begin
  if p_used is not null and jsonb_typeof(p_used) = 'array' then
    select coalesce(array_agg((val)::bigint), array[]::bigint[])
      into v_used_ids
    from jsonb_array_elements_text(p_used) as val
    where val ~ '^[0-9]+$';
  end if;

  select *
    into v_row
  from public.arena_question_bank
  where room_slug = p_room_slug
    and mode = 'mcq'
    and options is not null
    and jsonb_typeof(options) = 'array'
    and jsonb_array_length(options) >= 2
    and not (id = any(v_used_ids))
  order by random()
  limit 1;

  if not found then
    select *
      into v_row
    from public.arena_question_bank
    where room_slug = p_room_slug
      and mode = 'mcq'
      and options is not null
      and jsonb_typeof(options) = 'array'
      and jsonb_array_length(options) >= 2
    order by random()
    limit 1;
  end if;

  if not found then
    select *
      into v_row
    from public.arena_question_bank
    where mode = 'mcq'
      and options is not null
      and jsonb_typeof(options) = 'array'
      and jsonb_array_length(options) >= 2
    order by random()
    limit 1;
  end if;

  return v_row;
end;
$$;

create or replace function public._arena_mcq_correct_index(
  p_accepted jsonb,
  p_options jsonb
)
returns integer
language plpgsql
immutable
set search_path = public
as $$
declare
  v_first text := upper(btrim(coalesce(p_accepted ->> 0, '')));
  v_opt_len integer := case when jsonb_typeof(p_options) = 'array' then jsonb_array_length(p_options) else 0 end;
  v_i integer;
  v_cand text;
begin
  if v_first = 'A' and v_opt_len >= 1 then return 0; end if;
  if v_first = 'B' and v_opt_len >= 2 then return 1; end if;
  if v_first = 'C' and v_opt_len >= 3 then return 2; end if;
  if v_first = 'D' and v_opt_len >= 4 then return 3; end if;

  if p_accepted is not null and jsonb_typeof(p_accepted) = 'array' and v_opt_len > 0 then
    for v_cand in select lower(btrim(x)) from jsonb_array_elements_text(p_accepted) as x loop
      for v_i in 0..(v_opt_len - 1) loop
        if lower(btrim(coalesce(p_options ->> v_i, ''))) = v_cand then
          return v_i;
        end if;
      end loop;
    end loop;
  end if;

  return 0;
end;
$$;

create or replace function public.arena_solo_start(p_slug text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_slug text := lower(btrim(coalesce(p_slug, '')));
  v_room public.arena_rooms%rowtype;
  v_q public.arena_question_bank%rowtype;
  v_cidx integer;
  v_dur integer;
  v_ends timestamptz;
  v_session_id uuid;
begin
  if v_user_id is null then
    return jsonb_build_object('ok', false, 'status', 401, 'error', 'Unauthorized.');
  end if;

  select * into v_room from public.arena_rooms where slug = v_slug limit 1;
  if not found then
    return jsonb_build_object('ok', false, 'status', 404, 'error', 'Arena room not found.');
  end if;

  if not public._user_can_access_arena_room(v_room.id) then
    return jsonb_build_object('ok', false, 'status', 403, 'error', 'You do not have access to this arena room.');
  end if;

  v_q := public._arena_solo_pick_question(v_slug, '[]'::jsonb);
  if v_q.id is null then
    return jsonb_build_object('ok', false, 'status', 404, 'error', 'No solo questions available yet.');
  end if;

  v_cidx := public._arena_mcq_correct_index(v_q.accepted_answers, v_q.options);
  v_dur := greatest(10, least(coalesce(v_q.duration_sec, 20), 60));
  v_ends := now() + make_interval(secs => v_dur);

  insert into public.arena_solo_sessions (
    user_id,
    room_slug,
    room_name,
    status,
    q_index,
    checkpoint,
    best_question,
    points,
    current_question_id,
    current_correct_index,
    question_ends_at,
    used_question_ids
  ) values (
    v_user_id,
    v_slug,
    v_room.name,
    'playing',
    1,
    0,
    0,
    0,
    v_q.id,
    v_cidx,
    v_ends,
    jsonb_build_array(v_q.id)
  )
  returning id into v_session_id;

  return jsonb_build_object(
    'ok', true,
    'sessionId', v_session_id,
    'roomName', v_room.name,
    'status', 'playing',
    'qIndex', 1,
    'checkpoint', 0,
    'bestQuestion', 0,
    'points', 0,
    'questionEndsAt', v_ends,
    'durationSec', v_dur,
    'serverTime', now(),
    'question', jsonb_build_object(
      'text', v_q.question_text,
      'options', v_q.options,
      'imageUrl', v_q.question_image_url
    )
  );
end;
$$;

create or replace function public.arena_solo_answer(
  p_session_id uuid,
  p_choice_index integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_session public.arena_solo_sessions%rowtype;
  v_q public.arena_question_bank%rowtype;
  v_next_q public.arena_question_bank%rowtype;
  v_next_cidx integer;
  v_next_dur integer;
  v_next_ends timestamptz;
  v_letters text[] := array['A', 'B', 'C', 'D'];
  v_corr_letter text;
  v_corr_text text;
  v_is_timeout boolean := false;
  v_cleared_q integer;
  v_reached_cp boolean := false;
  v_new_points integer;
  v_new_best integer;
  v_new_cp integer;
  v_new_used jsonb;
begin
  if v_user_id is null then
    return jsonb_build_object('ok', false, 'status', 401, 'error', 'Unauthorized.');
  end if;

  select *
    into v_session
  from public.arena_solo_sessions
  where id = p_session_id
  for update;

  if not found or v_session.user_id <> v_user_id then
    return jsonb_build_object('ok', false, 'status', 404, 'error', 'Session not found.');
  end if;

  if v_session.status <> 'playing' then
    return jsonb_build_object('ok', false, 'status', 409, 'error', 'This question is already closed.');
  end if;

  select * into v_q from public.arena_question_bank where id = v_session.current_question_id;
  if not found then
    return jsonb_build_object('ok', false, 'status', 500, 'error', 'Current question missing.');
  end if;

  v_corr_letter := coalesce(v_letters[v_session.current_correct_index + 1], 'A');
  v_corr_text := coalesce(v_q.options ->> v_session.current_correct_index, '');

  if p_choice_index is null or p_choice_index < 0 or
     (v_session.question_ends_at is not null and now() > v_session.question_ends_at + interval '1 second') then
    v_is_timeout := true;
  end if;

  if (not v_is_timeout) and p_choice_index = v_session.current_correct_index then
    v_cleared_q := v_session.q_index;
    v_reached_cp := (v_cleared_q % 5 = 0);
    v_new_points := v_session.points + 10;
    v_new_best := greatest(v_session.best_question, v_cleared_q);
    v_new_cp := case when v_reached_cp then v_cleared_q else v_session.checkpoint end;

    v_next_q := public._arena_solo_pick_question(v_session.room_slug, v_session.used_question_ids);
    v_next_cidx := public._arena_mcq_correct_index(v_next_q.accepted_answers, v_next_q.options);
    v_next_dur := greatest(10, least(coalesce(v_next_q.duration_sec, 20), 60));
    v_next_ends := now() + make_interval(secs => v_next_dur);
    v_new_used := case
      when coalesce(v_session.used_question_ids, '[]'::jsonb) @> jsonb_build_array(v_next_q.id)
        then jsonb_build_array(v_next_q.id)
      else coalesce(v_session.used_question_ids, '[]'::jsonb) || jsonb_build_array(v_next_q.id)
    end;

    update public.arena_solo_sessions
    set q_index = v_cleared_q + 1,
        points = v_new_points,
        best_question = v_new_best,
        checkpoint = v_new_cp,
        current_question_id = v_next_q.id,
        current_correct_index = v_next_cidx,
        question_ends_at = v_next_ends,
        used_question_ids = v_new_used,
        updated_at = now()
    where id = v_session.id;

    return jsonb_build_object(
      'ok', true,
      'result', 'correct',
      'clearedQuestion', v_cleared_q,
      'reachedCheckpoint', v_reached_cp,
      'correctIndex', v_session.current_correct_index,
      'correctLetter', v_corr_letter,
      'correctText', v_corr_text,
      'explanation', coalesce(v_q.explanation, ''),
      'status', 'playing',
      'qIndex', v_cleared_q + 1,
      'points', v_new_points,
      'bestQuestion', v_new_best,
      'checkpoint', v_new_cp,
      'questionEndsAt', v_next_ends,
      'durationSec', v_next_dur,
      'serverTime', now(),
      'nextQuestion', jsonb_build_object(
        'text', v_next_q.question_text,
        'options', v_next_q.options,
        'imageUrl', v_next_q.question_image_url
      )
    );
  end if;

  update public.arena_solo_sessions
  set status = 'missed',
      question_ends_at = null,
      updated_at = now()
  where id = v_session.id;

  return jsonb_build_object(
    'ok', true,
    'result', case when v_is_timeout then 'timeout' else 'wrong' end,
    'correctIndex', v_session.current_correct_index,
    'correctLetter', v_corr_letter,
    'correctText', v_corr_text,
    'explanation', coalesce(v_q.explanation, ''),
    'status', 'missed',
    'points', v_session.points,
    'bestQuestion', v_session.best_question,
    'checkpoint', v_session.checkpoint
  );
end;
$$;

create or replace function public.arena_solo_resume(p_session_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_session public.arena_solo_sessions%rowtype;
  v_next_q public.arena_question_bank%rowtype;
  v_next_cidx integer;
  v_next_dur integer;
  v_next_ends timestamptz;
  v_resume_q integer;
  v_safe_points integer;
  v_new_used jsonb;
begin
  if v_user_id is null then
    return jsonb_build_object('ok', false, 'status', 401, 'error', 'Unauthorized.');
  end if;

  select *
    into v_session
  from public.arena_solo_sessions
  where id = p_session_id
  for update;

  if not found or v_session.user_id <> v_user_id then
    return jsonb_build_object('ok', false, 'status', 404, 'error', 'Session not found.');
  end if;

  if v_session.status <> 'missed' then
    return jsonb_build_object('ok', false, 'status', 409, 'error', 'Cannot resume this session right now.');
  end if;

  v_resume_q := v_session.checkpoint + 1;
  v_safe_points := v_session.checkpoint * 10;

  v_next_q := public._arena_solo_pick_question(v_session.room_slug, v_session.used_question_ids);
  v_next_cidx := public._arena_mcq_correct_index(v_next_q.accepted_answers, v_next_q.options);
  v_next_dur := greatest(10, least(coalesce(v_next_q.duration_sec, 20), 60));
  v_next_ends := now() + make_interval(secs => v_next_dur);
  v_new_used := case
    when coalesce(v_session.used_question_ids, '[]'::jsonb) @> jsonb_build_array(v_next_q.id)
      then jsonb_build_array(v_next_q.id)
    else coalesce(v_session.used_question_ids, '[]'::jsonb) || jsonb_build_array(v_next_q.id)
  end;

  update public.arena_solo_sessions
  set status = 'playing',
      q_index = v_resume_q,
      points = v_safe_points,
      current_question_id = v_next_q.id,
      current_correct_index = v_next_cidx,
      question_ends_at = v_next_ends,
      used_question_ids = v_new_used,
      updated_at = now()
  where id = v_session.id;

  return jsonb_build_object(
    'ok', true,
    'status', 'playing',
    'qIndex', v_resume_q,
    'checkpoint', v_session.checkpoint,
    'bestQuestion', v_session.best_question,
    'points', v_safe_points,
    'questionEndsAt', v_next_ends,
    'durationSec', v_next_dur,
    'serverTime', now(),
    'question', jsonb_build_object(
      'text', v_next_q.question_text,
      'options', v_next_q.options,
      'imageUrl', v_next_q.question_image_url
    )
  );
end;
$$;

create or replace function public.arena_solo_cashout(p_session_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_session public.arena_solo_sessions%rowtype;
  v_earned integer;
  v_new_xp integer := null;
begin
  if v_user_id is null then
    return jsonb_build_object('ok', false, 'status', 401, 'error', 'Unauthorized.');
  end if;

  select *
    into v_session
  from public.arena_solo_sessions
  where id = p_session_id
  for update;

  if not found or v_session.user_id <> v_user_id then
    return jsonb_build_object('ok', false, 'status', 404, 'error', 'Session not found.');
  end if;

  if v_session.xp_banked or v_session.status = 'finished' then
    return jsonb_build_object('ok', false, 'status', 409, 'error', 'Session already cashed out.');
  end if;

  v_earned := greatest(0, v_session.points);

  update public.arena_solo_sessions
  set status = 'finished',
      xp_banked = true,
      question_ends_at = null,
      updated_at = now()
  where id = v_session.id;

  if v_earned > 0 then
    update public.profiles
    set xp = coalesce(xp, 0) + v_earned,
        updated_at = now()
    where id = v_user_id
    returning xp into v_new_xp;
  else
    select xp into v_new_xp from public.profiles where id = v_user_id;
  end if;

  return jsonb_build_object(
    'ok', true,
    'status', 'finished',
    'points', v_session.points,
    'earnedXp', v_earned,
    'checkpoint', v_session.checkpoint,
    'bestQuestion', v_session.best_question,
    'xp', coalesce(v_new_xp, 0)
  );
end;
$$;

-- =========================================================================
-- 5. Database-backed atomic rate limiter
-- =========================================================================
create table if not exists public.api_rate_limits (
  bucket text primary key,
  hits integer not null default 0,
  window_started_at timestamptz not null default now()
);

alter table public.api_rate_limits enable row level security;

create or replace function public.check_rate_limit(
  p_bucket text,
  p_limit integer,
  p_window_sec integer
)
returns table (
  allowed boolean,
  remaining integer,
  retry_after_sec integer
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_bucket text := left(coalesce(p_bucket, 'default'), 180);
  v_limit integer := greatest(1, coalesce(p_limit, 30));
  v_window integer := greatest(1, coalesce(p_window_sec, 60));
  v_now timestamptz := now();
  v_row public.api_rate_limits%rowtype;
  v_elapsed numeric;
begin
  insert into public.api_rate_limits (bucket, hits, window_started_at)
  values (v_bucket, 1, v_now)
  on conflict (bucket) do update
  set hits = case
        when public.api_rate_limits.window_started_at <= v_now - make_interval(secs => v_window)
          then 1
        else public.api_rate_limits.hits + 1
      end,
      window_started_at = case
        when public.api_rate_limits.window_started_at <= v_now - make_interval(secs => v_window)
          then v_now
        else public.api_rate_limits.window_started_at
      end
  returning * into v_row;

  if v_row.hits <= v_limit then
    return query select true, greatest(0, v_limit - v_row.hits), 0;
  else
    v_elapsed := extract(epoch from (v_now - v_row.window_started_at));
    return query select false, 0, greatest(1, ceil(v_window - v_elapsed)::integer);
  end if;
end;
$$;

-- =========================================================================
-- 6. Fix RLS policies (tautology bug, arena room scoping, study_overviews)
-- =========================================================================
drop policy if exists "Members read squad memberships" on public.streak_squad_members;
create policy "Members read squad memberships"
  on public.streak_squad_members
  for select
  to authenticated
  using (user_id = (select auth.uid()) or public._user_in_squad(squad_id));

drop policy if exists "Authenticated read arena messages" on public.arena_messages;
create policy "Authenticated read arena messages"
  on public.arena_messages
  for select
  to authenticated
  using (public._user_can_access_arena_room(room_id));

drop policy if exists "oga_sessions_select_auth" on public.arena_oga_sessions;
create policy "oga_sessions_select_auth"
  on public.arena_oga_sessions
  for select
  to authenticated
  using (public._user_can_access_arena_room(room_id));

drop policy if exists "oga_queue_select_auth" on public.arena_oga_queue;
create policy "oga_queue_select_auth"
  on public.arena_oga_queue
  for select
  to authenticated
  using (public._user_can_access_arena_room(room_id));

drop policy if exists "oga_votes_select_auth" on public.arena_oga_votes;
create policy "oga_votes_select_auth"
  on public.arena_oga_votes
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.arena_oga_sessions s
      where s.session_id = arena_oga_votes.session_id
        and public._user_can_access_arena_room(s.room_id)
    )
  );

drop policy if exists "Authenticated read arena scores" on public.arena_scores;
create policy "Authenticated read arena scores"
  on public.arena_scores
  for select
  to authenticated
  using (public._user_can_access_arena_room(room_id));

drop policy if exists "Authenticated users can insert global study overviews" on public.study_overviews;

-- =========================================================================
-- 7. Tighten function EXECUTE grants
-- =========================================================================
revoke execute on function public.prevent_client_plan_mutation() from public, anon, authenticated;
revoke execute on function public._normalize_german_text(text) from public, anon, authenticated;
revoke execute on function public._arena_solo_pick_question(text, jsonb) from public, anon, authenticated;
revoke execute on function public._arena_mcq_correct_index(jsonb, jsonb) from public, anon, authenticated;

revoke execute on function public.record_verified_attempt(text, text, integer, jsonb, integer, text) from public, anon;
grant execute on function public.record_verified_attempt(text, text, integer, jsonb, integer, text) to authenticated, service_role;

revoke execute on function public.sync_expired_streak() from public, anon;
grant execute on function public.sync_expired_streak() to authenticated, service_role;

revoke execute on function public._user_can_access_arena_room(uuid) from public, anon;
grant execute on function public._user_can_access_arena_room(uuid) to authenticated, service_role;

revoke execute on function public._user_in_squad(uuid) from public, anon;
grant execute on function public._user_in_squad(uuid) to authenticated, service_role;

revoke execute on function public.arena_solo_start(text) from public, anon;
grant execute on function public.arena_solo_start(text) to authenticated, service_role;

revoke execute on function public.arena_solo_answer(uuid, integer) from public, anon;
grant execute on function public.arena_solo_answer(uuid, integer) to authenticated, service_role;

revoke execute on function public.arena_solo_resume(uuid) from public, anon;
grant execute on function public.arena_solo_resume(uuid) to authenticated, service_role;

revoke execute on function public.arena_solo_cashout(uuid) from public, anon;
grant execute on function public.arena_solo_cashout(uuid) to authenticated, service_role;

revoke execute on function public.check_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.check_rate_limit(text, integer, integer) to service_role;

revoke execute on function public.get_campus_streak_leaderboard(text, integer) from public, anon;
grant execute on function public.get_campus_streak_leaderboard(text, integer) to authenticated, service_role;

revoke execute on function public.get_my_streak_squads() from public, anon;
grant execute on function public.get_my_streak_squads() to authenticated, service_role;

revoke execute on function public.join_streak_squad_by_code(text) from public, anon;
grant execute on function public.join_streak_squad_by_code(text) to authenticated, service_role;

revoke execute on function public.increment_sponsor_click(uuid) from public, anon;
grant execute on function public.increment_sponsor_click(uuid) to authenticated, service_role;

revoke execute on function public.increment_views(text, text) from public, anon;
grant execute on function public.increment_views(text, text) to authenticated, service_role;

revoke execute on function public.arena_normalize_guess(text) from public, anon, authenticated;
grant execute on function public.arena_normalize_guess(text) to service_role;

revoke execute on function public.arena_is_guess_correct(text, jsonb, text) from public, anon, authenticated;
grant execute on function public.arena_is_guess_correct(text, jsonb, text) to service_role;

revoke execute on function public.arena_format_answer(jsonb, jsonb, text) from public, anon, authenticated;
grant execute on function public.arena_format_answer(jsonb, jsonb, text) to service_role;

-- =========================================================================
-- 8. Revoke excess table grants (non-destructive)
-- =========================================================================
revoke all on public.arena_rounds from public, anon, authenticated;
revoke all on public.arena_oga_answers from public, anon, authenticated;
revoke all on public.arena_question_bank from public, anon, authenticated;
revoke all on public.arena_solo_sessions from public, anon, authenticated;
revoke all on public.api_rate_limits from public, anon, authenticated;
revoke all on public.account_deletion_feedback from public, anon, authenticated;
revoke all on public.ai_health_logs from public, anon, authenticated;
revoke all on public.telemetry_events from public, anon, authenticated;
revoke all on public.scheduled_notifications from public, anon, authenticated;

grant all on public.arena_solo_sessions to service_role;
grant all on public.api_rate_limits to service_role;

revoke insert, update, delete, truncate, references, trigger on public.payments from public, anon, authenticated;
revoke select on public.payments from public, anon;
grant select on public.payments to authenticated;

revoke insert, update, delete, truncate, references, trigger on public.arena_rooms from public, anon, authenticated;
revoke select on public.arena_rooms from public, anon;
grant select on public.arena_rooms to authenticated;

revoke insert, update, delete, truncate, references, trigger on public.arena_messages from public, anon, authenticated;
revoke select on public.arena_messages from public, anon;
grant select on public.arena_messages to authenticated;

revoke insert, update, delete, truncate, references, trigger on public.arena_scores from public, anon, authenticated;
revoke select on public.arena_scores from public, anon;
grant select on public.arena_scores to authenticated;

revoke insert, update, delete, truncate, references, trigger on public.arena_oga_sessions from public, anon, authenticated;
revoke select on public.arena_oga_sessions from public, anon;
grant select on public.arena_oga_sessions to authenticated;

revoke insert, update, delete, truncate, references, trigger on public.arena_oga_queue from public, anon, authenticated;
revoke select on public.arena_oga_queue from public, anon;
grant select on public.arena_oga_queue to authenticated;

revoke insert, update, delete, truncate, references, trigger on public.arena_oga_votes from public, anon, authenticated;
revoke select on public.arena_oga_votes from public, anon;
grant select on public.arena_oga_votes to authenticated;

revoke insert, update, delete, truncate, references, trigger on public.study_overviews from public, anon, authenticated;
revoke select on public.study_overviews from public, anon;
grant select on public.study_overviews to authenticated;

revoke insert, update, delete, truncate, references, trigger on public.study_sponsors from public, anon, authenticated;
grant select on public.study_sponsors to authenticated;
revoke insert, update, delete, truncate, references, trigger on public.study_materials from public, anon, authenticated;
grant select on public.study_materials to authenticated;
revoke insert, update, delete, truncate, references, trigger on public.course_sections from public, anon, authenticated;
grant select on public.course_sections to authenticated;
revoke insert, update, delete, truncate, references, trigger on public.quizzes from public, anon, authenticated;
grant select on public.quizzes to authenticated;

revoke all on public.profiles from public, anon;
revoke delete, truncate, references, trigger on public.profiles from authenticated;
grant select, insert, update on public.profiles to authenticated;

revoke insert, update, delete, truncate, references, trigger on public.question_attempts from public, anon, authenticated;
revoke select on public.question_attempts from public, anon;
grant select on public.question_attempts to authenticated;
