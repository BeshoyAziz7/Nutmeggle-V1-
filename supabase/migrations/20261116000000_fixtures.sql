create table if not exists public.fixtures (
  id uuid primary key default gen_random_uuid(),
  external_id text not null,
  gameweek integer not null,
  home_team text not null,
  away_team text not null,
  home_short text,
  away_short text,
  home_crest text,
  away_crest text,
  kickoff_at timestamptz not null,
  home_score integer,
  away_score integer,
  status text not null default 'scheduled',
  constraint fixtures_external_id_key unique (external_id),
  constraint fixtures_teams_differ check (home_team <> away_team),
  constraint fixtures_scores_non_negative check (
    (home_score is null or home_score >= 0)
    and (away_score is null or away_score >= 0)
  ),
  constraint fixtures_status_valid check (
    status in ('scheduled', 'live', 'finished', 'postponed', 'cancelled')
  )
);

alter table public.fixtures add column if not exists home_short text;
alter table public.fixtures add column if not exists away_short text;
alter table public.fixtures add column if not exists home_crest text;
alter table public.fixtures add column if not exists away_crest text;

comment on table public.fixtures is
  'Match list. Written by the seeding job (service role); readable by any signed-in user.';
comment on column public.fixtures.home_short is
  'Short display name for the home team (e.g. "Man United"). Nullable; fall back to home_team.';
comment on column public.fixtures.away_short is
  'Short display name for the away team. Nullable; fall back to away_team.';
comment on column public.fixtures.home_crest is
  'Home team badge image URL from the fixtures provider. Nullable.';
comment on column public.fixtures.away_crest is
  'Away team badge image URL from the fixtures provider. Nullable.';
comment on column public.fixtures.external_id is
  'Id from the upstream results provider. Unique so re-seeding is idempotent.';
comment on column public.fixtures.kickoff_at is
  'Kickoff time, stored as UTC. Predictions lock at this instant.';
comment on column public.fixtures.status is
  'scheduled | live | finished | postponed | cancelled';

create index if not exists fixtures_gameweek_idx on public.fixtures (gameweek);
create index if not exists fixtures_kickoff_at_idx on public.fixtures (kickoff_at);

alter table public.fixtures enable row level security;

drop policy if exists "Fixtures are readable by signed-in users" on public.fixtures;
create policy "Fixtures are readable by signed-in users"
  on public.fixtures
  for select
  to authenticated
  using (true);

revoke insert, update, delete on public.fixtures from anon;
