create table if not exists public.predictions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  fixture_id uuid not null references public.fixtures (id) on delete cascade,
  home_pred integer not null,
  away_pred integer not null,
  points integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint predictions_user_fixture_key unique (user_id, fixture_id),
  constraint predictions_home_pred_non_negative check (home_pred >= 0),
  constraint predictions_away_pred_non_negative check (away_pred >= 0),
  constraint predictions_points_non_negative check (points >= 0)
);

comment on table public.predictions is
  'One predicted scoreline per user and fixture. Writable by its owner until kickoff; scored by the service role.';
comment on column public.predictions.points is
  '2 exact, 1 correct result, 0 wrong; null until the scoring job runs. Written only by the scoring job (service role).';

create index if not exists predictions_user_id_idx on public.predictions (user_id);
create index if not exists predictions_fixture_id_idx on public.predictions (fixture_id);

alter table public.predictions enable row level security;

drop policy if exists "Users can read their own predictions" on public.predictions;
create policy "Users can read their own predictions"
  on public.predictions
  for select
  to authenticated
  using (auth.uid() = user_id);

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
    )
  )
  with check (
    auth.uid() = user_id
    and exists (
      select 1
      from public.fixtures f
      where f.id = predictions.fixture_id
        and f.kickoff_at > now()
    )
  );

create or replace function public.enforce_prediction_kickoff()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    return new;
  end if;

  if tg_op = 'UPDATE'
     and new.home_pred is not distinct from old.home_pred
     and new.away_pred is not distinct from old.away_pred then
    return new;
  end if;

  if exists (
    select 1
    from public.fixtures f
    where f.id = new.fixture_id
      and f.kickoff_at <= now()
  ) then
    raise exception 'This match has already kicked off' using errcode = '42501';
  end if;

  return new;
end;
$$;

revoke all on function public.enforce_prediction_kickoff() from public;

drop trigger if exists predictions_enforce_kickoff on public.predictions;
create trigger predictions_enforce_kickoff
  before insert or update on public.predictions
  for each row
  execute function public.enforce_prediction_kickoff();

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists predictions_touch_updated_at on public.predictions;
create trigger predictions_touch_updated_at
  before update on public.predictions
  for each row
  execute function public.touch_updated_at();

revoke insert, update, delete on public.predictions from anon;
revoke insert, update, delete on public.predictions from authenticated;
grant insert (user_id, fixture_id, home_pred, away_pred) on public.predictions to authenticated;
grant update (home_pred, away_pred) on public.predictions to authenticated;
