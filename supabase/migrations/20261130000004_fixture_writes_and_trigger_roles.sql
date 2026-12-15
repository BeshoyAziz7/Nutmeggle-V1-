revoke insert, update, delete on public.fixtures from public;
revoke insert, update, delete on public.fixtures from anon;
revoke insert, update, delete on public.fixtures from authenticated;

create or replace function public.enforce_prediction_kickoff()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  f public.fixtures%rowtype;
begin
  if auth.role() = 'service_role'
     or (
       auth.role() is null
       and session_user in ('postgres', 'supabase_admin')
     ) then
    return new;
  end if;

  if tg_op = 'UPDATE'
     and new.home_pred is not distinct from old.home_pred
     and new.away_pred is not distinct from old.away_pred then
    return new;
  end if;

  select * into f from public.fixtures where id = new.fixture_id;
  if not found then
    return new;
  end if;

  if f.kickoff_at <= now() then
    raise exception 'This match has already kicked off' using errcode = '42501';
  end if;

  if f.gameweek <> public.current_gameweek() then
    raise exception 'Picks are only open for the current gameweek' using errcode = '42501';
  end if;

  return new;
end;
$$;

revoke all on function public.enforce_prediction_kickoff() from public;
revoke all on function public.enforce_prediction_kickoff() from anon;
revoke all on function public.enforce_prediction_kickoff() from authenticated;

comment on function public.enforce_prediction_kickoff() is
  'Blocks prediction writes after kickoff or outside the current gameweek; exempts service-role and database-owner writes, plus pick-unchanged updates.';
