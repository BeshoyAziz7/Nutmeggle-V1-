create or replace function public.save_prediction(
  p_fixture uuid,
  p_home_pred integer,
  p_away_pred integer
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_id uuid;
  v_fixture public.fixtures%rowtype;
begin
  if v_user is null then
    raise exception 'You need to be signed in to save a pick' using errcode = '42501';
  end if;

  insert into public.predictions (user_id, fixture_id, home_pred, away_pred)
  select v_user, f.id, p_home_pred, p_away_pred
  from public.fixtures f
  where f.id = p_fixture
    and f.kickoff_at > now()
    and f.gameweek = public.current_gameweek()
  on conflict (user_id, fixture_id) do update
  set home_pred = excluded.home_pred,
      away_pred = excluded.away_pred
  returning id into v_id;

  if v_id is not null then
    return;
  end if;

  select * into v_fixture from public.fixtures where id = p_fixture;
  if not found then
    raise exception 'That fixture no longer exists' using errcode = 'P0002';
  end if;

  if v_fixture.kickoff_at <= now() then
    raise exception 'This match has already kicked off' using errcode = '42501';
  end if;

  raise exception 'Picks are only open for the current gameweek' using errcode = '42501';
end;
$$;

comment on function public.save_prediction(uuid, integer, integer) is
  'Creates or updates the caller''s pick in one atomic statement, enforcing kickoff and the current gameweek.';

revoke all on function public.save_prediction(uuid, integer, integer) from public;
revoke all on function public.save_prediction(uuid, integer, integer) from anon;
revoke all on function public.save_prediction(uuid, integer, integer) from authenticated;
grant execute on function public.save_prediction(uuid, integer, integer) to authenticated, service_role;
