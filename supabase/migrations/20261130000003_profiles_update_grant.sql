revoke update on public.profiles from public;
revoke update on public.profiles from anon;
revoke update on public.profiles from authenticated;

revoke update (id, username, created_at) on public.profiles
  from public, anon, authenticated;

grant update (username) on public.profiles to authenticated;
