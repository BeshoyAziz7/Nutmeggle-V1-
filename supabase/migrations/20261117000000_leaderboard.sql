create or replace function public.leaderboard(p_gameweek integer default null)
returns table (
  username text,
  total_points bigint,
  exact_scores bigint,
  "rank" bigint,
  is_me boolean
)
language sql
security definer
set search_path = ''
stable
as $$
  with picked as (
    select
      p.user_id,
      p.points,
      f.status,
      f.gameweek
    from public.predictions p
    join public.fixtures f on f.id = p.fixture_id
  ),
  totals as (
    select
      pk.user_id as uid,
      coalesce(sum(pk.points) filter (where pk.status = 'finished'), 0)::bigint as pts,
      count(*) filter (where pk.status = 'finished' and pk.points = 2)::bigint as exacts
    from picked pk
    where p_gameweek is null
       or pk.gameweek = p_gameweek
    group by pk.user_id
  )
  select
    pr.username,
    t.pts,
    t.exacts,
    rank() over (order by t.pts desc, t.exacts desc) as "rank",
    coalesce(t.uid = auth.uid(), false) as is_me
  from totals t
  join public.profiles pr on pr.id = t.uid
  order by t.pts desc, t.exacts desc, pr.username asc;
$$;

comment on function public.leaderboard(integer) is
  'All-time (p_gameweek is null) or per-gameweek standings: username, total points, exact scores and rank. Ties break on exact scores. Reads every prediction behind RLS via SECURITY DEFINER, but returns aggregates only — never another user''s picks.';

revoke all on function public.leaderboard(integer) from public;
revoke all on function public.leaderboard(integer) from anon;
grant execute on function public.leaderboard(integer) to authenticated;
grant execute on function public.leaderboard(integer) to service_role;
