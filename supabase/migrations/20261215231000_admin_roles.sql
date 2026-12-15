-- Admin Hub roles, plus a last-seen time so Active users can show
-- who currently has the app open. Built-in slugs stay in place so
-- review and new-account logic keep working.

create table if not exists public.roles (
  slug text primary key,
  name text not null unique,
  description text not null default '',
  system boolean not null default false,
  sort_order integer not null default 0
);

insert into public.roles (slug, name, description, system, sort_order) values
  ('staff', 'Staff', 'Default role for people who join.', true, 1),
  ('discipline_lead', 'Discipline lead', 'Owns a discipline queue.', true, 2),
  ('coo', 'COO', 'Reviews proposed work.', true, 3),
  ('elt', 'ELT', 'Executive leadership.', true, 4)
on conflict (slug) do nothing;

do $$
declare
  constraint_name text;
begin
  select con.conname into constraint_name
  from pg_constraint con
  join pg_attribute att
    on att.attrelid = con.conrelid
   and att.attnum = any (con.conkey)
  where con.conrelid = 'public.people'::regclass
    and con.contype = 'c'
    and att.attname = 'role'
  limit 1;

  if constraint_name is not null then
    execute format('alter table public.people drop constraint %I', constraint_name);
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'people_role_fkey'
      and conrelid = 'public.people'::regclass
  ) then
    alter table public.people
      add constraint people_role_fkey
      foreign key (role) references public.roles (slug)
      on update cascade
      on delete restrict;
  end if;
end $$;

alter table public.people add column if not exists last_seen_at timestamptz;

create index if not exists people_role_idx on public.people (role);
create index if not exists people_last_seen_idx on public.people (last_seen_at desc);

alter table public.roles enable row level security;

drop policy if exists roles_weidert on public.roles;
create policy roles_weidert on public.roles
for all to authenticated
using ((select auth.jwt() ->> 'email') ilike '%@weidert.com')
with check ((select auth.jwt() ->> 'email') ilike '%@weidert.com');

revoke all on public.roles from anon, public;
grant select, insert, update, delete on public.roles to authenticated;
