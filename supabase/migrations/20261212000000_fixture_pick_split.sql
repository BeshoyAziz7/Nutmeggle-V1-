create or replace function public.fixture_pick_split(p_fixture uuid)
returns table (
  home_picks bigint,
  draw_picks bigint,
  away_picks bigint,
  total_picks bigint
)
language sql
security definer
set search_path = ''
stable
as $$
  with tally as (
    select
      count(*) filter (where p.home_pred > p.away_pred) as home_count,
      count(*) filter (where p.home_pred = p.away_pred) as draw_count,
      count(*) filter (where p.home_pred < p.away_pred) as away_count,
      count(*) as total_count
    from public.predictions p
    where p.fixture_id = p_fixture
  )
  select
    case when t.total_count >= 5 then t.home_count else 0 end as home_picks,
    case when t.total_count >= 5 then t.draw_count else 0 end as draw_picks,
    case when t.total_count >= 5 then t.away_count else 0 end as away_picks,
    t.total_count as total_picks
  from tally t;
$$;

comment on function public.fixture_pick_split(uuid) is
  'How a fixture''s picks split between a home win, a draw and an away win. One row, three counts and a total; reads every prediction behind RLS via SECURITY DEFINER, but never returns a user id, a username or a scoreline. Below five picks the counts are zero and only the total is returned, so a small group cannot be picked apart.';

revoke all on function public.fixture_pick_split(uuid) from public;
revoke all on function public.fixture_pick_split(uuid) from anon;
grant execute on function public.fixture_pick_split(uuid) to authenticated;
grant execute on function public.fixture_pick_split(uuid) to service_role;
