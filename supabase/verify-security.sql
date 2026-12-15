with expected_tables(name) as (
  values
    ('profiles'),
    ('fixtures'),
    ('predictions'),
    ('leagues'),
    ('league_members'),
    ('league_join_attempts'),
    ('push_tokens'),
    ('notification_log'),
    ('rank_snapshots')
)
select
  'table ' || e.name as check,
  case
    when c.oid is null then 'MISSING table'
    when c.relrowsecurity then 'ok'
    else 'MISSING row level security'
  end as result
from expected_tables e
left join pg_class c
  on c.relname = e.name
 and c.relnamespace = 'public'::regnamespace
order by 1;

with expected(fn, args) as (
  values
    ('handle_new_user', ''),
    ('username_available', 'text'),
    ('enforce_prediction_kickoff', ''),
    ('score_fixtures', ''),
    ('score_fixtures_for', 'uuid[]'),
    ('leaderboard', 'integer'),
    ('fixture_pick_split', 'uuid'),
    ('current_gameweek', ''),
    ('server_now', ''),
    ('save_prediction', 'uuid,integer,integer'),
    ('create_league', 'text'),
    ('join_league', 'text'),
    ('leave_league', 'uuid'),
    ('remove_league_member', 'uuid,uuid'),
    ('my_leagues', ''),
    ('league_roster', 'uuid'),
    ('league_leaderboard', 'uuid,integer'),
    ('import_fixtures', 'text,text,jsonb,text[]'),
    ('generate_join_code', ''),
    ('is_league_member', 'uuid'),
    ('is_league_owner', 'uuid'),
    ('rescore_fixture_predictions', ''),
    ('register_push_token', 'text,text'),
    ('unregister_push_token', 'text'),
    ('delete_own_account', '')
)
select
  'function ' || e.fn || '(' || e.args || ')' as check,
  case
    when to_regprocedure('public.' || e.fn || '(' || e.args || ')') is null
      then 'MISSING'
    else 'ok'
  end as result
from expected e
order by 1;

select
  'constraint ' || c.conname as check,
  case
    when c.convalidated then 'ok (checked on every row)'
    else 'ok (new rows only, not validated yet)'
  end as result
from pg_constraint c
where c.conrelid = to_regclass('public.predictions')
  and c.conname in (
    'predictions_home_pred_max',
    'predictions_away_pred_max',
    'predictions_points_range'
  )
order by 1;

select
  'anon can run ' || p.proname as check,
  case
    when has_function_privilege('anon', p.oid, 'execute') then 'YES (revoke it)'
    else 'no'
  end as result
from pg_proc p
where p.pronamespace = 'public'::regnamespace
  and p.proname in (
    'score_fixtures',
    'score_fixtures_for',
    'save_prediction',
    'leaderboard',
    'league_leaderboard',
    'fixture_pick_split',
    'join_league',
    'create_league',
    'import_fixtures',
    'current_gameweek',
    'server_now',
    'generate_join_code',
    'register_push_token',
    'unregister_push_token',
    'delete_own_account'
  )
order by 1;

select
  'authenticated may UPDATE ' || t.table_name || '.' || t.column_name as check,
  case
    when has_column_privilege(
      'authenticated',
      t.table_schema || '.' || t.table_name,
      t.column_name,
      'UPDATE'
    ) then 'YES (revoke it)'
    else 'no'
  end as result
from (values
  ('public', 'predictions', 'points'),
  ('public', 'predictions', 'user_id'),
  ('public', 'predictions', 'fixture_id'),
  ('public', 'profiles', 'created_at'),
  ('public', 'profiles', 'id'),
  ('public', 'leagues', 'join_code'),
  ('public', 'leagues', 'owner_id')
) as t(table_schema, table_name, column_name)
where to_regclass(t.table_schema || '.' || t.table_name) is not null
order by 1;

do $$
declare
  scores_above_nine bigint;
  bad_points bigint;
  total_predictions bigint;
begin
  if to_regclass('public.predictions') is null then
    raise notice 'predictions table is missing: run the migrations in README.md';
    return;
  end if;

  select
    count(*) filter (where home_pred > 9 or away_pred > 9),
    count(*) filter (where points is not null and points not in (0, 1, 2)),
    count(*)
  into scores_above_nine, bad_points, total_predictions
  from public.predictions;

  raise notice 'scores above 9: %, bad points: %, total predictions: %',
    scores_above_nine, bad_points, total_predictions;
end $$;

select
  'join_league carries the 10-per-10-minute limit' as check,
  case
    when exists (
      select 1
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public'
        and p.proname = 'join_league'
        and p.prosrc ilike '%league_join_attempts%'
    ) then 'ok'
    else 'MISSING (run 20261130000005_league_join_hardening.sql)'
  end as result;
