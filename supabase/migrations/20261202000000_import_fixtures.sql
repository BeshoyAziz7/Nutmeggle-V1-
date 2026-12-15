alter table public.fixtures add column if not exists competition text;
alter table public.fixtures add column if not exists season text;

comment on column public.fixtures.competition is
  'Provider competition code (e.g. "PL"). Null only on rows created before the importer recorded it.';
comment on column public.fixtures.season is
  'Provider season (e.g. "2025"). Null only on rows created before the importer recorded it.';

create index if not exists fixtures_competition_season_idx
  on public.fixtures (competition, season);

create or replace function public.import_fixtures(
  p_competition text,
  p_season text,
  p_fixtures jsonb,
  p_seen_external_ids text[]
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  written integer := 0;
  removed integer := 0;
  expected integer;
  seen text[];
begin
  if p_competition is null or btrim(p_competition) = '' then
    raise exception 'import_fixtures: competition is required';
  end if;
  if p_season is null or btrim(p_season) = '' then
    raise exception 'import_fixtures: season is required';
  end if;
  if p_fixtures is null or jsonb_typeof(p_fixtures) <> 'array' then
    raise exception 'import_fixtures: fixtures must be a JSON array';
  end if;

  expected := jsonb_array_length(p_fixtures);
  if expected = 0 then
    raise exception 'import_fixtures: refusing to import an empty fixture list';
  end if;

  seen := array_remove(p_seen_external_ids, null);
  if seen is null or cardinality(seen) = 0 then
    raise exception 'import_fixtures: the provider match list is required';
  end if;

  if exists (
    select 1
    from jsonb_to_recordset(p_fixtures) as r(external_id text)
    where r.external_id is not null
      and not (r.external_id = any(seen))
  ) then
    raise exception 'import_fixtures: a mapped fixture is missing from the provider list';
  end if;

  insert into public.fixtures (
    external_id,
    competition,
    season,
    gameweek,
    home_team,
    away_team,
    home_short,
    away_short,
    home_crest,
    away_crest,
    kickoff_at,
    home_score,
    away_score,
    status
  )
  select
    r.external_id,
    p_competition,
    p_season,
    r.gameweek,
    r.home_team,
    r.away_team,
    r.home_short,
    r.away_short,
    r.home_crest,
    r.away_crest,
    r.kickoff_at,
    r.home_score,
    r.away_score,
    r.status
  from jsonb_to_recordset(p_fixtures) as r(
    external_id text,
    gameweek integer,
    home_team text,
    away_team text,
    home_short text,
    away_short text,
    home_crest text,
    away_crest text,
    kickoff_at timestamptz,
    home_score integer,
    away_score integer,
    status text
  )
  on conflict (external_id) do update set
    competition = excluded.competition,
    season = excluded.season,
    gameweek = excluded.gameweek,
    home_team = excluded.home_team,
    away_team = excluded.away_team,
    home_short = excluded.home_short,
    away_short = excluded.away_short,
    home_crest = excluded.home_crest,
    away_crest = excluded.away_crest,
    kickoff_at = excluded.kickoff_at,
    home_score = excluded.home_score,
    away_score = excluded.away_score,
    status = excluded.status;

  get diagnostics written = row_count;

  if written <> expected then
    raise exception 'import_fixtures: wrote % of % fixtures', written, expected;
  end if;

  delete from public.fixtures f
  where not (f.external_id = any(seen))
    and (
      f.competition = p_competition
      or (
        f.competition is null
        and f.season is null
        and f.external_id ~ '^[0-9]+$'
      )
    );

  get diagnostics removed = row_count;

  return jsonb_build_object('written', written, 'removed', removed);
end;
$$;

comment on function public.import_fixtures(text, text, jsonb, text[]) is
  'Atomically upserts one competition season and deletes fixtures the provider no longer lists. Returns {written, removed}.';

revoke all on function public.import_fixtures(text, text, jsonb, text[]) from public;
revoke all on function public.import_fixtures(text, text, jsonb, text[]) from anon;
revoke all on function public.import_fixtures(text, text, jsonb, text[]) from authenticated;
grant execute on function public.import_fixtures(text, text, jsonb, text[]) to service_role;

notify pgrst, 'reload schema';
