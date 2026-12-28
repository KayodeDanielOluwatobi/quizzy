-- Prevent Word Rush from repeating clues within a 15-round match or back-to-back.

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
  v_last uuid := case
    when p_used is not null and array_length(p_used, 1) > 0 then p_used[array_length(p_used, 1)]
    else null
  end;
begin
  -- 1. Prefer unused clues from the current room.
  select * into v_row
  from public.arena_word_rush_bank
  where room_slug = p_slug
    and (p_used is null or not (id = any(p_used)))
  order by random()
  limit 1;

  -- 2. If room clues are exhausted during a match, pull unused clues from other rooms.
  if not found then
    select * into v_row
    from public.arena_word_rush_bank
    where p_used is null or not (id = any(p_used))
    order by random()
    limit 1;
  end if;

  -- 3. Last resort: recycle room clues excluding the immediately previous clue.
  if not found then
    select * into v_row
    from public.arena_word_rush_bank
    where room_slug = p_slug
      and (v_last is null or id <> v_last)
    order by random()
    limit 1;
  end if;

  if not found then
    select * into v_row
    from public.arena_word_rush_bank
    where v_last is null or id <> v_last
    order by random()
    limit 1;
  end if;

  return v_row;
end;
$$;

revoke all on function public._wr_pick_entry(text, uuid[]) from public, anon, authenticated;
