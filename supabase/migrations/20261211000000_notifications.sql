create table if not exists public.push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  expo_push_token text not null unique,
  platform text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint push_tokens_token_length
    check (char_length(expo_push_token) between 10 and 255),
  constraint push_tokens_platform
    check (platform in ('ios', 'android'))
);

comment on table public.push_tokens is
  'Expo push tokens for each signed-in device. Written only by register_push_token/unregister_push_token.';
comment on column public.push_tokens.expo_push_token is
  'Device token from expo-notifications. Unique, so one phone maps to at most one user.';
comment on column public.push_tokens.updated_at is
  'Refreshed on every app start, so a stale token can be spotted later.';

create table if not exists public.notification_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null,
  dedupe_key text not null,
  sent_at timestamptz not null default now(),
  constraint notification_log_kind
    check (kind in ('picks', 'results', 'passed')),
  constraint notification_log_key_length
    check (char_length(dedupe_key) between 1 and 100),
  constraint notification_log_user_kind_key unique (user_id, kind, dedupe_key)
);

comment on table public.notification_log is
  'One row per notification accepted by Expo. Stops the scheduled job sending the same gameweek twice. Service-role only.';
comment on column public.notification_log.dedupe_key is
  'Event identity, e.g. results-gw-12. Unique per user and kind.';

create table if not exists public.rank_snapshots (
  user_id uuid not null references auth.users (id) on delete cascade,
  scope text not null,
  rank integer not null,
  captured_at timestamptz not null default now(),
  constraint rank_snapshots_rank_positive check (rank >= 1),
  constraint rank_snapshots_scope_length check (char_length(scope) between 1 and 60),
  primary key (user_id, scope)
);

comment on table public.rank_snapshots is
  'Each user''s all-time rank at the previous notification run, per competition/season scope. Service-role only.';
comment on column public.rank_snapshots.scope is
  'Competition and season, e.g. PL-2025. A new scope starts with no baseline.';

alter table public.push_tokens enable row level security;
alter table public.notification_log enable row level security;
alter table public.rank_snapshots enable row level security;

revoke all on table public.push_tokens from public, anon, authenticated;
revoke all on table public.notification_log from public, anon, authenticated;
revoke all on table public.rank_snapshots from public, anon, authenticated;

grant select, insert, update, delete on table public.push_tokens to service_role;
grant select, insert, update, delete on table public.notification_log to service_role;
grant select, insert, update, delete on table public.rank_snapshots to service_role;

create or replace function public.register_push_token(p_token text, p_platform text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_token text := btrim(p_token);
begin
  if auth.uid() is null then
    raise exception 'Not signed in.';
  end if;
  if v_token is null or char_length(v_token) < 10 then
    raise exception 'Invalid push token.';
  end if;
  if p_platform not in ('ios', 'android') then
    raise exception 'Invalid platform.';
  end if;

  insert into public.push_tokens (user_id, expo_push_token, platform)
  values (auth.uid(), v_token, p_platform)
  on conflict (expo_push_token) do update
    set user_id = excluded.user_id,
        platform = excluded.platform,
        updated_at = now();
end;
$$;

comment on function public.register_push_token(text, text) is
  'Stores the caller''s Expo push token. Reassigns a token that another account used on the same phone.';

create or replace function public.unregister_push_token(p_token text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.push_tokens
  where expo_push_token = btrim(p_token)
    and user_id = auth.uid();
end;
$$;

comment on function public.unregister_push_token(text) is
  'Removes the caller''s own push token, for example when they turn notifications off or sign out.';

revoke all on function public.register_push_token(text, text) from public, anon, authenticated;
revoke all on function public.unregister_push_token(text) from public, anon, authenticated;
grant execute on function public.register_push_token(text, text) to authenticated, service_role;
grant execute on function public.unregister_push_token(text) to authenticated, service_role;
