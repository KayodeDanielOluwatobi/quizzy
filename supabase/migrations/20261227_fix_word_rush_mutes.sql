-- Fix Word Rush state RPC: arena_mutes -> arena_room_mutes.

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
    select 1 from public.arena_room_mutes where user_id = v_uid and room_id = v_room.id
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
