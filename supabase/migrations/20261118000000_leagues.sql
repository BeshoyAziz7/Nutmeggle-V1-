create table if not exists public.leagues (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  join_code text not null unique,
  owner_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint leagues_name_length check (char_length(btrim(name)) between 3 and 40),
  constraint leagues_join_code_format check (join_code ~ '^[A-Z0-9]{6}$')
);

comment on table public.leagues is
  'A private league. Identified by a short join code; only its members can read it.';
comment on column public.leagues.join_code is
  'Six characters from A-Z0-9 (ambiguous 0/O/1/I excluded by create_league). Members share it to invite others.';

create table if not exists public.league_members (
  league_id uuid not null references public.leagues (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (league_id, user_id)
);

comment on table public.league_members is
  'Membership of a league. Written only by the league functions, never directly by the app.';

create index if not exists league_members_user_id_idx on public.league_members (user_id);

create or replace function public.is_league_member(p_league uuid)
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1
    from public.league_members m
    where m.league_id = p_league
      and m.user_id = auth.uid()
  );
$$;

comment on function public.is_league_member(uuid) is
  'Whether the caller belongs to the given league. SECURITY DEFINER so RLS policies can use it without recursing.';

create or replace function public.is_league_owner(p_league uuid)
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1
    from public.leagues l
    where l.id = p_league
      and l.owner_id = auth.uid()
  );
$$;

comment on function public.is_league_owner(uuid) is
  'Whether the caller owns the given league. SECURITY DEFINER so RLS policies can use it without recursing.';

alter table public.leagues enable row level security;
alter table public.league_members enable row level security;

drop policy if exists "Members can read their leagues" on public.leagues;
create policy "Members can read their leagues"
  on public.leagues
  for select
  to authenticated
  using (public.is_league_member(id));

drop policy if exists "Owners can rename their league" on public.leagues;
create policy "Owners can rename their league"
  on public.leagues
  for update
  to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

drop policy if exists "Owners can delete their league" on public.leagues;
create policy "Owners can delete their league"
  on public.leagues
  for delete
  to authenticated
  using (owner_id = auth.uid());

drop policy if exists "Members can read their league roster" on public.league_members;
create policy "Members can read their league roster"
  on public.league_members
  for select
  to authenticated
  using (public.is_league_member(league_id));

create or replace function public.create_league(p_name text)
returns table (id uuid, name text, join_code text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_name text := btrim(p_name);
  v_code text;
  v_id uuid;
  v_attempt integer := 0;
begin
  if auth.uid() is null then
    raise exception 'You need to be signed in to create a league' using errcode = '42501';
  end if;

  if v_name is null or char_length(v_name) < 3 or char_length(v_name) > 40 then
    raise exception 'League name must be between 3 and 40 characters' using errcode = '22023';
  end if;

  loop
    v_attempt := v_attempt + 1;

    select string_agg(substr(v_alphabet, 1 + floor(random() * length(v_alphabet))::integer, 1), '')
      into v_code
      from generate_series(1, 6);

    begin
      insert into public.leagues as l (name, join_code, owner_id)
      values (v_name, v_code, auth.uid())
      returning l.id into v_id;
      exit;
    exception
      when unique_violation then
        if v_attempt >= 10 then
          raise;
        end if;
    end;
  end loop;

  insert into public.league_members (league_id, user_id)
  values (v_id, auth.uid());

  return query select l.id, l.name, l.join_code from public.leagues l where l.id = v_id;
end;
$$;

comment on function public.create_league(text) is
  'Creates a league owned by the caller, with a fresh join code, and adds the caller as its first member.';

create or replace function public.join_league(p_code text)
returns table (id uuid, name text, join_code text, already_member boolean)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code text := upper(btrim(p_code));
  v_league public.leagues;
  v_existing boolean;
begin
  if auth.uid() is null then
    raise exception 'You need to be signed in to join a league' using errcode = '42501';
  end if;

  if v_code is null or v_code !~ '^[A-Z0-9]{6}$' then
    raise exception 'That is not a valid league code' using errcode = '22023';
  end if;

  select * into v_league from public.leagues l where l.join_code = v_code;
  if not found then
    raise exception 'No league found with that code' using errcode = 'P0002';
  end if;

  select exists (
    select 1
    from public.league_members m
    where m.league_id = v_league.id
      and m.user_id = auth.uid()
  ) into v_existing;

  if not v_existing then
    insert into public.league_members (league_id, user_id)
    values (v_league.id, auth.uid());
  end if;

  return query select v_league.id, v_league.name, v_league.join_code, v_existing;
end;
$$;

comment on function public.join_league(text) is
  'Adds the caller to the league with the given code. Idempotent: joining twice is not an error.';

create or replace function public.leave_league(p_league uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner_id uuid;
  v_successor uuid;
begin
  if auth.uid() is null then
    raise exception 'You need to be signed in to leave a league' using errcode = '42501';
  end if;

  select l.owner_id into v_owner_id from public.leagues l where l.id = p_league;
  if not found then
    raise exception 'That league no longer exists' using errcode = 'P0002';
  end if;

  if v_owner_id = auth.uid() then
    select m.user_id
      into v_successor
      from public.league_members m
      where m.league_id = p_league
        and m.user_id <> auth.uid()
      order by m.joined_at asc, m.user_id asc
      limit 1;

    if v_successor is null then
      delete from public.leagues l where l.id = p_league;
      return;
    end if;

    update public.leagues l set owner_id = v_successor where l.id = p_league;
  end if;

  delete from public.league_members m
  where m.league_id = p_league
    and m.user_id = auth.uid();
end;
$$;

comment on function public.leave_league(uuid) is
  'Removes the caller from a league. An owner hands ownership to the longest-standing remaining member, or the league is deleted when the last member leaves.';

create or replace function public.remove_league_member(p_league uuid, p_member uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'You need to be signed in to manage a league' using errcode = '42501';
  end if;

  if not public.is_league_owner(p_league) then
    raise exception 'Only the league creator can remove members' using errcode = 'P0001';
  end if;

  if p_member = auth.uid() then
    raise exception 'The creator cannot be removed; delete the league instead' using errcode = 'P0001';
  end if;

  delete from public.league_members m
  where m.league_id = p_league
    and m.user_id = p_member;
end;
$$;

comment on function public.remove_league_member(uuid, uuid) is
  'Removes another member from a league. Only the league owner may call it.';

create or replace function public.my_leagues()
returns table (
  id uuid,
  name text,
  join_code text,
  is_owner boolean,
  member_count bigint,
  created_at timestamptz
)
language sql
security definer
set search_path = ''
stable
as $$
  select
    l.id,
    l.name,
    l.join_code,
    (l.owner_id = auth.uid()) as is_owner,
    (select count(*) from public.league_members m2 where m2.league_id = l.id)::bigint as member_count,
    l.created_at
  from public.leagues l
  join public.league_members m
    on m.league_id = l.id
   and m.user_id = auth.uid()
  order by l.created_at desc, l.name asc;
$$;

comment on function public.my_leagues() is
  'The leagues the caller belongs to, newest first, with the member count.';

create or replace function public.league_roster(p_league uuid)
returns table (
  user_id uuid,
  username text,
  is_owner boolean,
  joined_at timestamptz,
  is_me boolean
)
language plpgsql
security definer
set search_path = ''
stable
as $$
begin
  if not public.is_league_member(p_league) then
    raise exception 'You are not a member of this league' using errcode = 'P0001';
  end if;

  return query
    select
      m.user_id,
      pr.username,
      (l.owner_id = m.user_id) as is_owner,
      m.joined_at,
      (m.user_id = auth.uid()) as is_me
    from public.league_members m
    join public.profiles pr on pr.id = m.user_id
    join public.leagues l on l.id = m.league_id
    where m.league_id = p_league
    order by (l.owner_id = m.user_id) desc, m.joined_at asc, pr.username asc;
end;
$$;

comment on function public.league_roster(uuid) is
  'The members of a league, owner first. Readable by members only.';

create or replace function public.league_leaderboard(p_league uuid, p_gameweek integer default null)
returns table (
  username text,
  total_points bigint,
  exact_scores bigint,
  "rank" bigint,
  is_me boolean
)
language plpgsql
security definer
set search_path = ''
stable
as $$
begin
  if not public.is_league_member(p_league) then
    raise exception 'You are not a member of this league' using errcode = 'P0001';
  end if;

  return query
    with picked as (
      select
        p.user_id,
        p.points,
        f.status,
        f.gameweek
      from public.predictions p
      join public.fixtures f on f.id = p.fixture_id
      join public.league_members m
        on m.user_id = p.user_id
       and m.league_id = p_league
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
end;
$$;

comment on function public.league_leaderboard(uuid, integer) is
  'All-time (p_gameweek is null) or per-gameweek standings for one league: username, total points, exact scores and rank. Members only.';

revoke all on public.leagues from anon;
revoke all on public.league_members from anon;

revoke insert, update, delete on public.leagues from authenticated;
revoke insert, update, delete on public.league_members from authenticated;

grant select on public.leagues to authenticated;
grant select on public.league_members to authenticated;
grant update (name) on public.leagues to authenticated;
grant delete on public.leagues to authenticated;

revoke all on function public.is_league_member(uuid) from public, anon;
revoke all on function public.is_league_owner(uuid) from public, anon;
revoke all on function public.create_league(text) from public, anon;
revoke all on function public.join_league(text) from public, anon;
revoke all on function public.leave_league(uuid) from public, anon;
revoke all on function public.remove_league_member(uuid, uuid) from public, anon;
revoke all on function public.my_leagues() from public, anon;
revoke all on function public.league_roster(uuid) from public, anon;
revoke all on function public.league_leaderboard(uuid, integer) from public, anon;

grant execute on function public.is_league_member(uuid) to authenticated, service_role;
grant execute on function public.is_league_owner(uuid) to authenticated, service_role;
grant execute on function public.create_league(text) to authenticated, service_role;
grant execute on function public.join_league(text) to authenticated, service_role;
grant execute on function public.leave_league(uuid) to authenticated, service_role;
grant execute on function public.remove_league_member(uuid, uuid) to authenticated, service_role;
grant execute on function public.my_leagues() to authenticated, service_role;
grant execute on function public.league_roster(uuid) to authenticated, service_role;
grant execute on function public.league_leaderboard(uuid, integer) to authenticated, service_role;
