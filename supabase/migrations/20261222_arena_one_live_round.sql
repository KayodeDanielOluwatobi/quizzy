-- Several players hitting 0s together could each create a new round.
-- Retire any duplicates first, then allow only one live round per room.
update public.arena_rounds r
set status = 'expired'
where r.status = 'live'
  and exists (
    select 1 from public.arena_rounds n
    where n.room_id = r.room_id
      and n.status = 'live'
      and (n.starts_at, n.id) > (r.starts_at, r.id)
  );

create unique index if not exists arena_rounds_one_live_per_room
  on public.arena_rounds (room_id)
  where status = 'live';
