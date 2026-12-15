-- Only @weidert.com accounts can be created, and only signed-in
-- Weidert accounts can read or change the portal tables.

create or replace function public.enforce_weidert_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email is null or lower(new.email) not like '%@weidert.com' then
    raise exception 'Only @weidert.com addresses can sign in';
  end if;
  return new;
end;
$$;

revoke all on function public.enforce_weidert_email() from public, anon, authenticated;
grant execute on function public.enforce_weidert_email() to supabase_auth_admin;

-- The previous app inserted into public.profiles, which no longer exists.
drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.handle_new_user();

drop trigger if exists enforce_weidert_email on auth.users;
create trigger enforce_weidert_email
before insert or update of email on auth.users
for each row
execute function public.enforce_weidert_email();

drop policy if exists people_workspace on public.people;
drop policy if exists disciplines_workspace on public.disciplines;
drop policy if exists work_items_workspace on public.work_items;

revoke all on public.people from anon;
revoke all on public.disciplines from anon;
revoke all on public.work_items from anon;

create policy people_weidert on public.people
for all to authenticated
using ((select auth.jwt() ->> 'email') ilike '%@weidert.com')
with check ((select auth.jwt() ->> 'email') ilike '%@weidert.com');

create policy disciplines_weidert on public.disciplines
for all to authenticated
using ((select auth.jwt() ->> 'email') ilike '%@weidert.com')
with check ((select auth.jwt() ->> 'email') ilike '%@weidert.com');

create policy work_items_weidert on public.work_items
for all to authenticated
using ((select auth.jwt() ->> 'email') ilike '%@weidert.com')
with check ((select auth.jwt() ->> 'email') ilike '%@weidert.com');
