create or replace function public.score_fixtures_for(p_fixture_ids uuid[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  scored integer;
begin
  update public.predictions p
  set points = null
  from public.fixtures f
  where f.id = p.fixture_id
    and f.id = any (p_fixture_ids)
    and p.points is not null
    and (
      f.status <> 'finished'
      or f.home_score is null
      or f.away_score is null
    );

  update public.predictions p
  set points = case
    when p.home_pred = f.home_score and p.away_pred = f.away_score then 2
    when sign(p.home_pred - p.away_pred) = sign(f.home_score - f.away_score) then 1
    else 0
  end
  from public.fixtures f
  where f.id = p.fixture_id
    and f.id = any (p_fixture_ids)
    and f.status = 'finished'
    and f.home_score is not null
    and f.away_score is not null;

  get diagnostics scored = row_count;
  return scored;
end;
$$;

comment on function public.score_fixtures_for(uuid[]) is
  'Clears then recomputes predictions.points for the given fixtures only (2 exact, 1 result, 0 wrong). Used by the scoring tests.';

revoke all on function public.score_fixtures_for(uuid[]) from public;
revoke all on function public.score_fixtures_for(uuid[]) from anon;
revoke all on function public.score_fixtures_for(uuid[]) from authenticated;
grant execute on function public.score_fixtures_for(uuid[]) to service_role;

create or replace function public.score_fixtures()
returns integer
language sql
security definer
set search_path = ''
as $$
  select public.score_fixtures_for(
    (select array_agg(f.id) from public.fixtures f)
  );
$$;

comment on function public.score_fixtures() is
  'Clears predictions.points for non-scorable fixtures, then recomputes every finished fixture (2 exact, 1 result, 0 wrong). Idempotent; run after importing results.';

revoke all on function public.score_fixtures() from public;
revoke all on function public.score_fixtures() from anon;
revoke all on function public.score_fixtures() from authenticated;
grant execute on function public.score_fixtures() to service_role;

notify pgrst, 'reload schema';
