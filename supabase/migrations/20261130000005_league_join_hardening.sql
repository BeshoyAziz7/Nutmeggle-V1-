create or replace function public.generate_join_code()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_bytes bytea := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
  v_code text := '';
  v_i integer;
begin
  for v_i in 0..5 loop
    v_code := v_code
      || substr(v_alphabet, 1 + (get_byte(v_bytes, v_i) % length(v_alphabet)), 1);
  end loop;

  return v_code;
end;
$$;

comment on function public.generate_join_code() is
  'A random six-character league code drawn from pg_strong_random() bytes, using the unambiguous A-Z2-9 alphabet.';

revoke all on function public.generate_join_code() from public, anon, authenticated;

create table if not exists public.league_join_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  attempted_at timestamptz not null default now()
);

comment on table public.league_join_attempts is
  'Failed league join attempts, used to rate-limit code guessing. Written only by join_league().';

create index if not exists league_join_attempts_user_time_idx
  on public.league_join_attempts (user_id, attempted_at desc);

alter table public.league_join_attempts enable row level security;

revoke all on public.league_join_attempts from public, anon, authenticated;

create or replace function public.create_league(p_name text)
returns table (id uuid, name text, join_code text)
language plpgsql
security definer
set search_path = ''
as $$
declare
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
    v_code := public.generate_join_code();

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
  'Creates a league owned by the caller, with a fresh cryptographically random join code, and adds the caller as its first member.';

revoke all on function public.create_league(text) from public, anon;
grant execute on function public.create_league(text) to authenticated, service_role;

create or replace function public.join_league(p_code text)
returns table (id uuid, name text, join_code text, already_member boolean)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_code text := upper(btrim(p_code));
  v_league public.leagues%rowtype;
  v_existing boolean;
  v_failed integer;
  v_window constant interval := interval '10 minutes';
  v_max_failed constant integer := 10;
begin
  if v_user is null then
    raise exception 'You need to be signed in to join a league' using errcode = '42501';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('league_join:' || v_user::text, 0));

  delete from public.league_join_attempts a
  where a.user_id = v_user
    and a.attempted_at < now() - v_window;

  select count(*) into v_failed
  from public.league_join_attempts a
  where a.user_id = v_user;

  if v_failed >= v_max_failed then
    raise exception 'Too many join attempts. Please try again later.' using errcode = 'P0001';
  end if;

  if v_code is null or v_code !~ '^[A-Z0-9]{6}$' then
    insert into public.league_join_attempts (user_id) values (v_user);
    return;
  end if;

  select * into v_league from public.leagues l where l.join_code = v_code;
  if not found then
    insert into public.league_join_attempts (user_id) values (v_user);
    return;
  end if;

  select exists (
    select 1
    from public.league_members m
    where m.league_id = v_league.id
      and m.user_id = v_user
  ) into v_existing;

  if not v_existing then
    insert into public.league_members (league_id, user_id)
    values (v_league.id, v_user);
  end if;

  return query select v_league.id, v_league.name, v_league.join_code, v_existing;
end;
$$;

comment on function public.join_league(text) is
  'Adds the caller to the league with the given code. Idempotent; a malformed or unknown code returns no rows and counts against a 10-per-10-minute failure limit.';

revoke all on function public.join_league(text) from public, anon;
grant execute on function public.join_league(text) to authenticated, service_role;
