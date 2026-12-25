-- Defer canned Postgres banter when the user explicitly swipe-replies to a bot message
-- or mentions @bot, so /api/arena/bot-reply handles it with a real AI response and zero double-replies.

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
  v_is_explicit_ai boolean := false;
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
  if v_user_id is null then return jsonb_build_object('ok', false, 'status', 401, 'error', 'Unauthorized.'); end if;
  if v_slug = '' or v_text = '' then return jsonb_build_object('ok', false, 'status', 400, 'error', 'Message cannot be empty.'); end if;
  if v_text ~* '(https?://|www\.|t\.me/|wa\.me/|bit\.ly/)' then return jsonb_build_object('ok', false, 'status', 400, 'error', 'Links are not allowed inside quiz arenas.'); end if;
  if exists (select 1 from public.arena_messages where user_id = v_user_id and created_at > v_now - interval '400 milliseconds') then
    return jsonb_build_object('ok', false, 'status', 429, 'error', 'Easy! Wait a second before sending again.');
  end if;
  select * into v_room from public.arena_rooms where slug = v_slug limit 1;
  if not found then return jsonb_build_object('ok', false, 'status', 404, 'error', 'Room not found.'); end if;
  select * into v_profile from public.profiles where id = v_user_id limit 1;
  v_access_err := public._arena_check_access(v_room.track_scope, v_room.is_pro_only, v_profile.study_track, v_profile.plan, v_profile.plan_renews_at);
  if v_access_err is not null then return jsonb_build_object('ok', false, 'status', 403, 'error', v_access_err); end if;
  v_handle := case
    when nullif(btrim(coalesce(v_profile.username, '')), '') is not null then '@' || btrim(v_profile.username)
    when nullif(btrim(coalesce(v_profile.preferred_name, '')), '') is not null then btrim(v_profile.preferred_name)
    else 'Scholar'
  end;
  v_reply_clean := public._arena_sanitize_reply_to(p_reply_to);
  v_meta := case when v_reply_clean is not null then jsonb_build_object('reply_to', v_reply_clean) else '{}'::jsonb end;
  if p_round_id is not null then
    select * into v_round from public.arena_rounds where id = p_round_id and room_id = v_room.id limit 1;
    v_has_round := found;
  end if;
  if not v_has_round then
    select * into v_round from public.arena_rounds where room_id = v_room.id and status = 'live' order by starts_at desc limit 1;
    v_has_round := found;
  end if;
  if v_has_round then
    v_is_open := (v_round.status = 'live' and v_round.winner_user_id is null and v_round.ends_at >= v_now);
    if v_is_open then
      v_correct := public.arena_is_guess_correct(v_text, v_round.accepted_answers, case when v_round.mode = 'mcq' then 'mcq' else 'type' end);
    end if;
  end if;
  if not v_correct or not v_has_round then
    insert into public.arena_messages (room_id, user_id, handle, body, kind, meta, created_at)
    values (v_room.id, v_user_id, v_handle, v_text, 'chat', v_meta, v_now) returning * into v_msg;

    v_is_explicit_ai := (
      (v_reply_clean is not null and lower(coalesce(v_reply_clean ->> 'handle', '')) like '%bot%')
      or v_text ~* '(^|\s)@bot\b'
    );
    v_is_banter_trigger := (
      not v_is_explicit_ai
      and v_text ~* '(network|slow|calm down|wicked|cheat|rig|abeg|wait|hard|easy|why i miss|na wa|omo|wahala)'
    );

    if v_is_banter_trigger and not exists (
      select 1 from public.arena_messages where room_id = v_room.id and kind = 'bot_banter' and created_at > v_now - interval '8 seconds'
    ) then
      v_banter_text := public._arena_pick_banter(v_text, v_handle);
      insert into public.arena_messages (room_id, user_id, handle, body, kind, meta, created_at)
      values (v_room.id, null, 'Sability Bot', v_banter_text, 'bot_banter',
        jsonb_build_object('reply_to', jsonb_build_object('id', v_msg.id::text, 'handle', v_handle, 'body', left(v_text, 120))),
        v_now + interval '1 millisecond') returning * into v_banter_msg;
    end if;
    return jsonb_build_object('ok', true, 'won', false,
      'alreadyWon', (v_has_round and v_round.winner_user_id is not null),
      'expired', (v_has_round and v_round.ends_at < v_now and v_round.winner_user_id is null),
      'message', to_jsonb(v_msg),
      'banterMessage', case when v_banter_msg.id is not null then to_jsonb(v_banter_msg) else null end,
      'serverTime', v_now);
  end if;
  select * into v_round from public.arena_rounds where id = v_round.id for update;
  if v_round.status <> 'live' or v_round.winner_user_id is not null or v_round.ends_at < v_now then
    insert into public.arena_messages (room_id, user_id, handle, body, kind, meta, created_at)
    values (v_room.id, v_user_id, v_handle, v_text, 'chat', v_meta, v_now) returning * into v_msg;
    return jsonb_build_object('ok', true, 'won', false,
      'alreadyWon', (v_round.winner_user_id is not null),
      'expired', (v_round.ends_at < v_now and v_round.winner_user_id is null),
      'message', to_jsonb(v_msg), 'serverTime', v_now);
  end if;
  v_winner_ms := greatest(0, floor(extract(epoch from (v_now - v_round.starts_at)) * 1000)::integer);
  v_time_sec := to_char(v_winner_ms / 1000.0, 'FM999990.0');
  v_answer_label := public.arena_format_answer(v_round.accepted_answers, v_round.options, v_round.mode);
  insert into public.arena_messages (room_id, user_id, handle, body, kind, meta, created_at)
  values (v_room.id, v_user_id, v_handle, v_text, 'chat', v_meta, v_now) returning * into v_msg;
  update public.arena_rounds set status = 'won', winner_user_id = v_user_id, winner_handle = v_handle, winner_ms = v_winner_ms where id = v_round.id;
  insert into public.arena_scores (room_id, user_id, handle, points, wins, updated_at)
  values (v_room.id, v_user_id, v_handle, 10, 1, v_now)
  on conflict (room_id, user_id) do update set handle = excluded.handle, points = public.arena_scores.points + 10, wins = public.arena_scores.wins + 1, updated_at = v_now
  returning * into v_score;
  update public.profiles set xp = coalesce(xp, 0) + 10, updated_at = v_now where id = v_user_id;
  insert into public.arena_messages (room_id, user_id, handle, body, kind, meta, created_at)
  values (v_room.id, null, 'Sability Bot', btrim(v_handle || ' got it first in ' || v_time_sec || 's! (+10 pts) ' || coalesce(v_round.explanation, '')), 'bot_winner',
    jsonb_build_object('winner_handle', v_handle, 'winner_ms', v_winner_ms, 'answer', v_answer_label, 'explanation', coalesce(v_round.explanation, ''), 'points', 10, 'xp', 10),
    v_now + interval '1 millisecond') returning * into v_winner_msg;
  v_next_seed := public._arena_pick_speed_question(v_room.id, v_room.slug, 'type');
  v_next_starts_at := v_now + interval '2 milliseconds';
  v_next_ends_at := v_next_starts_at + make_interval(secs => coalesce(v_next_seed.duration_sec, 22));
  insert into public.arena_rounds (room_id, question_text, mode, options, accepted_answers, explanation, starts_at, ends_at, status)
  values (v_room.id, v_next_seed.question_text, v_next_seed.mode, v_next_seed.options, v_next_seed.accepted_answers, coalesce(v_next_seed.explanation, ''), v_next_starts_at, v_next_ends_at, 'live')
  returning * into v_next_round;
  select count(*)::integer into v_round_number from public.arena_rounds where room_id = v_room.id;
  insert into public.arena_messages (room_id, user_id, handle, body, kind, meta, created_at)
  values (v_room.id, null, 'Sability Bot', v_next_seed.question_text, 'bot_question',
    jsonb_build_object('round_id', v_next_round.id, 'mode', v_next_round.mode, 'options', v_next_round.options, 'starts_at', v_next_round.starts_at, 'ends_at', v_next_round.ends_at, 'round_number', v_round_number),
    v_next_starts_at) returning * into v_next_q_msg;
  v_safe_next_round := jsonb_build_object('id', v_next_round.id, 'question_text', v_next_round.question_text, 'mode', v_next_round.mode, 'options', v_next_round.options, 'starts_at', v_next_round.starts_at, 'ends_at', v_next_round.ends_at, 'status', v_next_round.status);
  return jsonb_build_object('ok', true, 'won', true, 'pointsAwarded', 10, 'winnerMs', v_winner_ms, 'message', to_jsonb(v_msg), 'winnerMessage', to_jsonb(v_winner_msg), 'nextRound', v_safe_next_round, 'nextQuestionMessage', to_jsonb(v_next_q_msg), 'roundNumber', v_round_number,
    'myScore', jsonb_build_object('user_id', v_score.user_id, 'handle', v_score.handle, 'points', v_score.points, 'wins', v_score.wins), 'serverTime', v_now);
end;
$$;

revoke all on function public.arena_submit_guess(text, uuid, text, jsonb) from public, anon;
grant execute on function public.arena_submit_guess(text, uuid, text, jsonb) to authenticated, service_role;
