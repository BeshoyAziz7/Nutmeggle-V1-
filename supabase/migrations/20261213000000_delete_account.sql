create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_league_id uuid;
  v_successor uuid;
begin
  if v_uid is null then
    raise exception 'You need to be signed in to delete your account'
      using errcode = '42501';
  end if;

  for v_league_id in
    select l.id from public.leagues l where l.owner_id = v_uid
  loop
    select m.user_id
      into v_successor
      from public.league_members m
      where m.league_id = v_league_id
        and m.user_id <> v_uid
      order by m.joined_at asc, m.user_id asc
      limit 1;

    if v_successor is null then
      delete from public.leagues l where l.id = v_league_id;
    else
      update public.leagues l set owner_id = v_successor where l.id = v_league_id;
    end if;
  end loop;

  delete from auth.users u where u.id = v_uid;
end;
$$;

comment on function public.delete_own_account() is
  'Deletes the caller''s own account and everything that cascades from it. Hands each owned league to its longest-standing other member first, or deletes it when the caller was the only member.';

revoke all on function public.delete_own_account() from public;
revoke all on function public.delete_own_account() from anon;
revoke all on function public.delete_own_account() from authenticated;
grant execute on function public.delete_own_account() to authenticated;
