-- Arena chat upgrades:
-- 1. arena_message_reactions (long-press emoji reactions synced via Realtime UPDATE on arena_messages.meta)
-- 2. arena_room_mutes (per-room notification mute toggle)
-- 3. arena_start_round (explicit Start button instead of auto-spawning on room enter)
-- 4. arena_toggle_reaction, arena_toggle_mute
-- 5. Updated arena_submit_guess (reply_to metadata + contextual Nigerian student bot banter)
-- 6. Updated arena_expire_round (pauses room after 2 consecutive unanswered timeouts)
-- 7. Updated arena_oga_act (reply_to metadata on oga_chat messages)

-- =========================================================================
-- 1. New tables & RLS
-- =========================================================================
create table if not exists public.arena_message_reactions (
  message_id uuid not null references public.arena_messages(id) on delete cascade,
  room_id uuid not null references public.arena_rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  emoji text not null check (char_length(btrim(emoji)) between 1 and 16),
  created_at timestamptz not null default now(),
  primary key (message_id, user_id, emoji)
);

create index if not exists idx_arena_message_reactions_msg
  on public.arena_message_reactions (message_id);

alter table public.arena_message_reactions enable row level security;

drop policy if exists "arena_reactions_select_auth" on public.arena_message_reactions;
create policy "arena_reactions_select_auth"
  on public.arena_message_reactions
  for select
  to authenticated
  using (public._user_can_access_arena_room(room_id));

revoke insert, update, delete, truncate, references, trigger on public.arena_message_reactions from public, anon, authenticated;
revoke select on public.arena_message_reactions from public, anon;
grant select on public.arena_message_reactions to authenticated;
grant all on public.arena_message_reactions to service_role;

create table if not exists public.arena_room_mutes (
  user_id uuid not null references auth.users(id) on delete cascade,
  room_id uuid not null references public.arena_rooms(id) on delete cascade,
  muted boolean not null default true,
  updated_at timestamptz not null default now(),
  primary key (user_id, room_id)
);

alter table public.arena_room_mutes enable row level security;

drop policy if exists "arena_room_mutes_select_own" on public.arena_room_mutes;
create policy "arena_room_mutes_select_own"
  on public.arena_room_mutes
  for select
  to authenticated
  using (user_id = (select auth.uid()));

revoke insert, update, delete, truncate, references, trigger on public.arena_room_mutes from public, anon, authenticated;
revoke select on public.arena_room_mutes from public, anon;
grant select on public.arena_room_mutes to authenticated;
grant all on public.arena_room_mutes to service_role;

-- =========================================================================
-- 2. Sanitize reply_to helper (server-side only)
-- =========================================================================
create or replace function public._arena_sanitize_reply_to(p_reply_to jsonb)
returns jsonb
language plpgsql
immutable
set search_path = public
as $$
declare
  v_id text;
  v_handle text;
  v_body text;
begin
  if p_reply_to is null or jsonb_typeof(p_reply_to) <> 'object' then
    return null;
  end if;
  v_id := left(btrim(coalesce(p_reply_to ->> 'id', '')), 80);
  v_handle := left(btrim(coalesce(p_reply_to ->> 'handle', '')), 40);
  v_body := left(btrim(coalesce(p_reply_to ->> 'body', '')), 140);
  if v_id = '' or v_body = '' then
    return null;
  end if;
  return jsonb_build_object(
    'id', v_id,
    'handle', case when v_handle = '' then 'Scholar' else v_handle end,
    'body', v_body
  );
end;
$$;

revoke all on function public._arena_sanitize_reply_to(jsonb) from public, anon, authenticated;
grant execute on function public._arena_sanitize_reply_to(jsonb) to service_role;

-- =========================================================================
-- 3. Explicit Speed Race Start Round RPC
-- =========================================================================
create or replace function public.arena_start_round(p_slug text)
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
  v_live public.arena_rounds%rowtype;
  v_seed public.arena_question_bank%rowtype;
  v_round public.arena_rounds%rowtype;
  v_q_msg public.arena_messages%rowtype;
  v_round_number integer;
  v_ends_at timestamptz;
begin
  if v_user_id is null then
    return jsonb_build_object('ok', false, 'status', 401, 'error', 'Unauthorized.');
  end if;

  select * into v_room from public.arena_rooms where slug = v_slug limit 1;
  if not found then
    return jsonb_build_object('ok', false, 'status', 404, 'error', 'Room not found.');
  end if;

  if not public._user_can_access_arena_room(v_room.id) then
    return jsonb_build_object('ok', false, 'status', 403, 'error', 'You do not have access to this arena room.');
  end if;

  -- Serialize start requests per room using row lock on arena_rooms
  perform 1 from public.arena_rooms where id = v_room.id for update;

  select * into v_live
  from public.arena_rounds
  where room_id = v_room.id and status = 'live'
  order by starts_at desc
  limit 1;

  if found then
    if v_live.ends_at > v_now then
      select count(*)::integer into v_round_number
      from public.arena_rounds
      where room_id = v_room.id;

      return jsonb_build_object(
        'ok', true,
        'alreadyLive', true,
        'round', jsonb_build_object(
          'id', v_live.id,
          'question_text', v_live.question_text,
          'mode', v_live.mode,
          'options', v_live.options,
          'starts_at', v_live.starts_at,
          'ends_at', v_live.ends_at,
          'status', v_live.status
        ),
        'roundNumber', v_round_number,
        'serverTime', v_now
      );
    else
      update public.arena_rounds set status = 'expired' where id = v_live.id;
    end if;
  end if;

  v_seed := public._arena_pick_speed_question(v_room.id, v_room.slug, 'type');
  v_ends_at := v_now + make_interval(secs => coalesce(v_seed.duration_sec, 22));

  insert into public.arena_rounds (
    room_id, question_text, mode, options, accepted_answers, explanation, starts_at, ends_at, status
  )
  values (
    v_room.id,
    v_seed.question_text,
    v_seed.mode,
    v_seed.options,
    v_seed.accepted_answers,
    coalesce(v_seed.explanation, ''),
    v_now,
    v_ends_at,
    'live'
  )
  returning * into v_round;

  select count(*)::integer into v_round_number
  from public.arena_rounds
  where room_id = v_room.id;

  insert into public.arena_messages (room_id, user_id, handle, body, kind, meta, created_at)
  values (
    v_room.id,
    null,
    'Sability Bot',
    v_seed.question_text,
    'bot_question',
    jsonb_build_object(
      'round_id', v_round.id,
      'mode', v_round.mode,
      'options', v_round.options,
      'starts_at', v_round.starts_at,
      'ends_at', v_round.ends_at,
      'round_number', v_round_number
    ),
    v_now
  )
  returning * into v_q_msg;

  return jsonb_build_object(
    'ok', true,
    'alreadyLive', false,
    'round', jsonb_build_object(
      'id', v_round.id,
      'question_text', v_round.question_text,
      'mode', v_round.mode,
      'options', v_round.options,
      'starts_at', v_round.starts_at,
      'ends_at', v_round.ends_at,
      'status', v_round.status
    ),
    'questionMessage', to_jsonb(v_q_msg),
    'roundNumber', v_round_number,
    'serverTime', v_now
  );
end;
$$;

-- =========================================================================
-- 4. Toggle reaction RPC (updates arena_messages.meta.reactions for Realtime)
-- =========================================================================
create or replace function public.arena_toggle_reaction(
  p_message_id uuid,
  p_emoji text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_emoji text := btrim(coalesce(p_emoji, ''));
  v_msg public.arena_messages%rowtype;
  v_reactions jsonb;
begin
  if v_user_id is null then
    return jsonb_build_object('ok', false, 'status', 401, 'error', 'Unauthorized.');
  end if;

  if v_emoji = '' or char_length(v_emoji) > 16 then
    return jsonb_build_object('ok', false, 'status', 400, 'error', 'Invalid reaction.');
  end if;

  select * into v_msg
  from public.arena_messages
  where id = p_message_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'status', 404, 'error', 'Message not found.');
  end if;

  if not public._user_can_access_arena_room(v_msg.room_id) then
    return jsonb_build_object('ok', false, 'status', 403, 'error', 'You do not have access to this room.');
  end if;

  if exists (
    select 1 from public.arena_message_reactions
    where message_id = p_message_id and user_id = v_user_id and emoji = v_emoji
  ) then
    delete from public.arena_message_reactions
    where message_id = p_message_id and user_id = v_user_id and emoji = v_emoji;
  else
    insert into public.arena_message_reactions (message_id, room_id, user_id, emoji)
    values (p_message_id, v_msg.room_id, v_user_id, v_emoji);
  end if;

  select coalesce(jsonb_object_agg(emoji, users), '{}'::jsonb)
  into v_reactions
  from (
    select emoji, jsonb_agg(user_id::text order by created_at asc) as users
    from public.arena_message_reactions
    where message_id = p_message_id
    group by emoji
  ) grouped;

  update public.arena_messages
  set meta = jsonb_set(coalesce(meta, '{}'::jsonb), '{reactions}', v_reactions, true)
  where id = p_message_id;

  return jsonb_build_object(
    'ok', true,
    'messageId', p_message_id,
    'reactions', v_reactions
  );
end;
$$;

-- =========================================================================
-- 5. Toggle room mute RPC
-- =========================================================================
create or replace function public.arena_toggle_mute(
  p_room_id uuid,
  p_muted boolean
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_muted boolean := coalesce(p_muted, true);
begin
  if v_user_id is null then
    return jsonb_build_object('ok', false, 'status', 401, 'error', 'Unauthorized.');
  end if;

  if not public._user_can_access_arena_room(p_room_id) then
    return jsonb_build_object('ok', false, 'status', 403, 'error', 'You do not have access to this room.');
  end if;

  insert into public.arena_room_mutes (user_id, room_id, muted, updated_at)
  values (v_user_id, p_room_id, v_muted, now())
  on conflict (user_id, room_id) do update set
    muted = excluded.muted,
    updated_at = now();

  return jsonb_build_object(
    'ok', true,
    'roomId', p_room_id,
    'muted', v_muted
  );
end;
$$;

-- =========================================================================
-- 6. Bot banter helper (contextual Nigerian student replies)
-- =========================================================================
create or replace function public._arena_pick_banter(p_text text, p_handle text)
returns text
language plpgsql
volatile
set search_path = public
as $$
declare
  v_low text := lower(coalesce(p_text, ''));
  v_pool text[];
begin
  if v_low ~* '(network|slow|lag|wifi|data|glo|mtn|airtel|service)' then
    v_pool := array[
      'No be my fault o ' || p_handle || ', blame your network provider. Lock in for the next one!',
      'Eyaa, network don do you dirty. Calm down, refresh small and come back strong!',
      'MTN/Glo no go rest today abi? No worry ' || p_handle || ', next question na your own.',
      'Your brain fast pass your network, I see am! Hold steady for the next drop.'
    ];
  elsif v_low ~* '(calm down|abeg|wait|easy|chill|slow down|too fast)' then
    v_pool := array[
      'Okay okay, I don hear you ' || p_handle || '. Deep breath, eyes on the screen!',
      'No vex ' || p_handle || ', this na Speed Race, not Sunday service. Ready up!',
      'Calm down ke? Exam hall no dey wait for anybody o, but I get your back.',
      'Alright chief, shaking the dust off. Show us what you got on the next round!'
    ];
  elsif v_low ~* '(wicked|cheat|rig|unfair|scam|hard|tough|impossible)' then
    v_pool := array[
      'Me? Wicked? Never ' || p_handle || '! Na JAMB syllabus I dey follow, I swear.',
      'No rigging here o, pure brainpower and fast thumbs. You go catch the next one!',
      'Hard question today, easy A1 tomorrow. Lock in ' || p_handle || '!',
      'Omo, even lecturer go pause small for that one. Keep pushing!'
    ];
  elsif v_low ~* '(why i miss|missed|almost|pain|cry|omo|na wa|wahala)' then
    v_pool := array[
      'Omo, pain dey! You almost had that one ' || p_handle || '. Run it back!',
      'No wahala ' || p_handle || ', one miss no spoil the streak. Next question loading!',
      'E pain me too for you sha. Wipe your eyes, dust your keyboard, go again!',
      'Na wa for this speed race o! Comeback season starts right now.'
    ];
  else
    v_pool := array[
      'I dey hear you loud and clear ' || p_handle || '! Ready to redeem yourself?',
      'Talk your talk ' || p_handle || ', just no let the next question pass you by!',
      'Noted! I still dey root for you sha. Keep typing sharp sharp!',
      'We move! No time to dwell, claim those 10 points next round.'
    ];
  end if;

  return v_pool[1 + floor(random() * array_length(v_pool, 1))::integer];
end;
$$;

revoke all on function public._arena_pick_banter(text, text) from public, anon, authenticated;
grant execute on function public._arena_pick_banter(text, text) to service_role;

-- =========================================================================
-- 7. Updated arena_submit_guess (adds p_reply_to + bot banter)
-- =========================================================================
drop function if exists public.arena_submit_guess(text, uuid, text);

create or replace function public.arena_submit_guess(
  p_slug text,
  p_round_id uuid default null,
  p_text text default '',
  p_reply_to jsonb default null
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
  v_banter_msg public.arena_messages%rowtype;
  v_reply_clean jsonb;
  v_meta jsonb;
  v_is_banter_trigger boolean := false;
  v_banter_text text;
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

  v_reply_clean := public._arena_sanitize_reply_to(p_reply_to);
  v_meta := case
    when v_reply_clean is not null then jsonb_build_object('reply_to', v_reply_clean)
    else '{}'::jsonb
  end;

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

  -- Non-winning path (with optional bot banter when user rants to bot)
  if not v_correct or not v_has_round then
    insert into public.arena_messages (room_id, user_id, handle, body, kind, meta, created_at)
    values (v_room.id, v_user_id, v_handle, v_text, 'chat', v_meta, v_now)
    returning * into v_msg;

    v_is_banter_trigger := (
      (v_reply_clean is not null and lower(coalesce(v_reply_clean ->> 'handle', '')) like '%bot%')
      or v_text ~* '(bot|network|slow|calm down|wicked|cheat|rig|abeg|wait|hard|easy|why i miss|na wa|omo|wahala)'
    );

    if v_is_banter_trigger and not exists (
      select 1 from public.arena_messages
      where room_id = v_room.id
        and kind = 'bot_banter'
        and created_at > v_now - interval '8 seconds'
    ) then
      v_banter_text := public._arena_pick_banter(v_text, v_handle);
      insert into public.arena_messages (room_id, user_id, handle, body, kind, meta, created_at)
      values (
        v_room.id,
        null,
        'Sability Bot',
        v_banter_text,
        'bot_banter',
        jsonb_build_object(
          'reply_to', jsonb_build_object(
            'id', v_msg.id::text,
            'handle', v_handle,
            'body', left(v_text, 120)
          )
        ),
        v_now + interval '1 millisecond'
      )
      returning * into v_banter_msg;
    end if;

    return jsonb_build_object(
      'ok', true,
      'won', false,
      'alreadyWon', (v_has_round and v_round.winner_user_id is not null),
      'expired', (v_has_round and v_round.ends_at < v_now and v_round.winner_user_id is null),
      'message', to_jsonb(v_msg),
      'banterMessage', case when v_banter_msg.id is not null then to_jsonb(v_banter_msg) else null end,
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
    values (v_room.id, v_user_id, v_handle, v_text, 'chat', v_meta, v_now)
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

  insert into public.arena_messages (room_id, user_id, handle, body, kind, meta, created_at)
  values (v_room.id, v_user_id, v_handle, v_text, 'chat', v_meta, v_now)
  returning * into v_msg;

  update public.arena_rounds
  set status = 'won',
      winner_user_id = v_user_id,
      winner_handle = v_handle,
      winner_ms = v_winner_ms
  where id = v_round.id;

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

-- =========================================================================
-- 8. Updated arena_expire_round (pauses after 2 consecutive unanswered rounds)
-- =========================================================================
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
  v_pause_msg public.arena_messages%rowtype;
  v_next_seed public.arena_question_bank%rowtype;
  v_next_round public.arena_rounds%rowtype;
  v_next_q_msg public.arena_messages%rowtype;
  v_next_starts_at timestamptz;
  v_next_ends_at timestamptz;
  v_round_number integer;
  v_did_expire boolean := false;
  v_recent_expired integer := 0;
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

  select * into v_round
  from public.arena_rounds
  where room_id = v_room.id and status = 'live'
  order by starts_at desc
  limit 1
  for update;
  v_has_live := found;

  if not v_has_live then
    select count(*)::integer into v_round_number
    from public.arena_rounds
    where room_id = v_room.id;

    return jsonb_build_object(
      'ok', true,
      'expired', false,
      'paused', true,
      'nextRound', null,
      'roundNumber', v_round_number,
      'serverTime', v_now
    );
  end if;

  if v_round.ends_at > v_now then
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

  -- Check if the last 2 rounds in this room both expired with no winner (including this one)
  select count(*)::integer into v_recent_expired
  from (
    select status, winner_user_id
    from public.arena_rounds
    where room_id = v_room.id
    order by starts_at desc
    limit 2
  ) last_two
  where status = 'expired' and winner_user_id is null;

  select count(*)::integer into v_round_number
  from public.arena_rounds
  where room_id = v_room.id;

  if v_recent_expired >= 2 then
    insert into public.arena_messages (room_id, user_id, handle, body, kind, meta, created_at)
    values (
      v_room.id,
      null,
      'Sability Bot',
      'Room paused since nobody answered. Tap Start whenever you''re ready!',
      'bot_banter',
      '{}'::jsonb,
      v_now + interval '1 millisecond'
    )
    returning * into v_pause_msg;

    return jsonb_build_object(
      'ok', true,
      'expired', true,
      'paused', true,
      'timeoutMessage', to_jsonb(v_timeout_msg),
      'pauseMessage', to_jsonb(v_pause_msg),
      'nextRound', null,
      'nextQuestionMessage', null,
      'roundNumber', v_round_number,
      'serverTime', v_now
    );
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

  if v_next_round.id is not null then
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
    'paused', false,
    'timeoutMessage', to_jsonb(v_timeout_msg),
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

-- =========================================================================
-- 9. Grants
-- =========================================================================
revoke all on function public.arena_start_round(text) from public, anon;
grant execute on function public.arena_start_round(text) to authenticated, service_role;

revoke all on function public.arena_toggle_reaction(uuid, text) from public, anon;
grant execute on function public.arena_toggle_reaction(uuid, text) to authenticated, service_role;

revoke all on function public.arena_toggle_mute(uuid, boolean) from public, anon;
grant execute on function public.arena_toggle_mute(uuid, boolean) to authenticated, service_role;

revoke all on function public.arena_submit_guess(text, uuid, text, jsonb) from public, anon;
grant execute on function public.arena_submit_guess(text, uuid, text, jsonb) to authenticated, service_role;

revoke all on function public.arena_expire_round(text, uuid) from public, anon;
grant execute on function public.arena_expire_round(text, uuid) to authenticated, service_role;
