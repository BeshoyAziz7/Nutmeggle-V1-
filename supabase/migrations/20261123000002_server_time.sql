create or replace function public.server_now()
returns timestamptz
language sql
stable
set search_path = ''
as $$
  select now();
$$;

comment on function public.server_now() is
  'Current database time, used to align the app clock with the pick lock.';

revoke all on function public.server_now() from public;
revoke all on function public.server_now() from anon;
grant execute on function public.server_now() to authenticated;
grant execute on function public.server_now() to service_role;
