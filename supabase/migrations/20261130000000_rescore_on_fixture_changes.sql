create or replace function public.score_fixtures()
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
    and f.status = 'finished'
    and f.home_score is not null
    and f.away_score is not null;

  get diagnostics scored = row_count;
  return scored;
end;
$$;

comment on function public.score_fixtures() is
  'Clears predictions.points for non-scorable fixtures, then recomputes every finished fixture (2 exact, 1 result, 0 wrong). Idempotent; run after importing results.';

revoke all on function public.score_fixtures() from public;
revoke all on function public.score_fixtures() from anon;
revoke all on function public.score_fixtures() from authenticated;
grant execute on function public.score_fixtures() to service_role;

create or replace function public.rescore_fixture_predictions()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.predictions p
  set points = case
    when new.status = 'finished'
      and new.home_score is not null
      and new.away_score is not null
    then case
      when p.home_pred = new.home_score and p.away_pred = new.away_score then 2
      when sign(p.home_pred - p.away_pred) = sign(new.home_score - new.away_score) then 1
      else 0
    end
    else null
  end
  where p.fixture_id = new.id;

  return null;
end;
$$;

comment on function public.rescore_fixture_predictions() is
  'Trigger function: clears or recomputes the points of every pick on a fixture whose status or score changed.';

revoke all on function public.rescore_fixture_predictions() from public;
revoke all on function public.rescore_fixture_predictions() from anon;
revoke all on function public.rescore_fixture_predictions() from authenticated;

drop trigger if exists fixtures_rescore_predictions on public.fixtures;
create trigger fixtures_rescore_predictions
  after update of status, home_score, away_score on public.fixtures
  for each row
  when (
    old.status is distinct from new.status
    or old.home_score is distinct from new.home_score
    or old.away_score is distinct from new.away_score
  )
  execute function public.rescore_fixture_predictions();

select public.score_fixtures();
