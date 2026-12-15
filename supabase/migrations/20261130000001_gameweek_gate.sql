create or replace function public.current_gameweek()
returns integer
language sql
stable
set search_path = ''
as $$
  with first_kickoffs as (
    select f.gameweek, min(f.kickoff_at) as first_kickoff
    from public.fixtures f
    group by f.gameweek
  ),
  week_activity as (
    select
      k.gameweek,
      k.first_kickoff,
      exists (
        select 1
        from public.fixtures f
        where f.gameweek = k.gameweek
          and f.status not in ('finished', 'postponed', 'cancelled')
          and f.kickoff_at > now() - interval '24 hours'
          and f.kickoff_at <= k.first_kickoff + interval '7 days'
      ) as has_open_fixture
    from first_kickoffs k
  )
  select coalesce(
    (
      select max(gameweek)
      from week_activity
      where has_open_fixture
        and first_kickoff <= now()
    ),
    (
      select min(gameweek)
      from week_activity
      where first_kickoff > now()
    ),
    (select max(gameweek) from public.fixtures),
    1
  )::integer;
$$;

comment on function public.current_gameweek() is
  'The gameweek open for picks: the latest week that has started and still has a match to play. Mirrors currentGameweek() in the app.';

revoke all on function public.current_gameweek() from public;
revoke all on function public.current_gameweek() from anon;
grant execute on function public.current_gameweek() to authenticated;
grant execute on function public.current_gameweek() to service_role;

drop policy if exists "Users can insert their own predictions before kickoff" on public.predictions;
create policy "Users can insert their own predictions before kickoff"
  on public.predictions
  for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1
      from public.fixtures f
      where f.id = predictions.fixture_id
        and f.kickoff_at > now()
        and f.gameweek = public.current_gameweek()
    )
  );

drop policy if exists "Users can update their own predictions before kickoff" on public.predictions;
create policy "Users can update their own predictions before kickoff"
  on public.predictions
  for update
  to authenticated
  using (
    auth.uid() = user_id
    and exists (
      select 1
      from public.fixtures f
      where f.id = predictions.fixture_id
        and f.kickoff_at > now()
        and f.gameweek = public.current_gameweek()
    )
  )
  with check (
    auth.uid() = user_id
    and exists (
      select 1
      from public.fixtures f
      where f.id = predictions.fixture_id
        and f.kickoff_at > now()
        and f.gameweek = public.current_gameweek()
    )
  );

drop policy if exists "Users can delete their own predictions before kickoff" on public.predictions;
create policy "Users can delete their own predictions before kickoff"
  on public.predictions
  for delete
  to authenticated
  using (
    auth.uid() = user_id
    and exists (
      select 1
      from public.fixtures f
      where f.id = predictions.fixture_id
        and f.kickoff_at > now()
        and f.gameweek = public.current_gameweek()
    )
  );

create or replace function public.enforce_prediction_kickoff()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  f public.fixtures%rowtype;
begin
  if auth.uid() is null then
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
  'Blocks prediction writes after kickoff or outside the current gameweek; exempts service-role scoring and pick-unchanged updates.';
