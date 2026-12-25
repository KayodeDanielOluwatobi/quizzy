-- Enforce at most one reaction emoji per user per arena message.
-- Tapping the same emoji removes it; tapping a different emoji replaces the previous one.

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
  v_had_same boolean := false;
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

  select exists (
    select 1 from public.arena_message_reactions
    where message_id = p_message_id
      and user_id = v_user_id
      and emoji = v_emoji
  ) into v_had_same;

  delete from public.arena_message_reactions
  where message_id = p_message_id
    and user_id = v_user_id;

  if not v_had_same then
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

revoke all on function public.arena_toggle_reaction(uuid, text) from public, anon;
grant execute on function public.arena_toggle_reaction(uuid, text) to authenticated, service_role;
