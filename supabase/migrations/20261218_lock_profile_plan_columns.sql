create or replace function public.prevent_client_plan_mutation()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if current_user in ('authenticated', 'anon') then
    if tg_op = 'INSERT' then
      new.plan := 'free';
      new.plan_renews_at := null;
    elsif tg_op = 'UPDATE' then
      new.plan := old.plan;
      new.plan_renews_at := old.plan_renews_at;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_client_plan_mutation on public.profiles;
create trigger trg_prevent_client_plan_mutation
  before insert or update on public.profiles
  for each row
  execute function public.prevent_client_plan_mutation();
