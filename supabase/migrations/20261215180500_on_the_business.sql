-- On the Business, phase 1: shared people and disciplines, plus work items.
-- Status stays in this app until a Productive sync exists. The Productive
-- task list id is stored so a later sync does not depend on the list name.

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke all on function public.set_updated_at() from public, anon;
grant execute on function public.set_updated_at() to authenticated;

create table public.people (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text unique,
  role text not null default 'staff' check (role in ('staff', 'discipline_lead', 'coo', 'elt')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.disciplines (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  owner_id uuid references public.people (id),
  sort_order integer not null default 0
);

create table public.work_items (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  attachment_url text,
  item_type text not null check (item_type in ('fix', 'project', 'rock')),
  breadth text not null default 'discipline' check (breadth in ('discipline', 'agency')),
  discipline_id uuid not null references public.disciplines (id),
  status text not null check (
    status in ('proposed', 'approved', 'parked', 'declined', 'active', 'shipped', 'closed')
  ),
  requester_name text not null,
  requester_email text,
  owner_id uuid references public.people (id),
  decline_reason text,
  problem text,
  scope text,
  definition_of_done text,
  success_measure text,
  review_date date,
  affected text,
  estimated_hours numeric(8, 1),
  target_date date,
  documentation_url text,
  productive_task_list_id text,
  elt_confirmed boolean not null default false,
  sort_order bigint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint work_items_fix_stays_in_discipline check (
    item_type <> 'fix' or breadth = 'discipline'
  ),
  constraint work_items_decline_reason check (
    status <> 'declined'
    or (decline_reason is not null and length(trim(decline_reason)) > 0)
  ),
  constraint work_items_active_details check (
    item_type = 'fix'
    or status not in ('active', 'shipped', 'closed')
    or (
      owner_id is not null
      and problem is not null and length(trim(problem)) > 0
      and scope is not null and length(trim(scope)) > 0
      and definition_of_done is not null and length(trim(definition_of_done)) > 0
      and success_measure is not null and length(trim(success_measure)) > 0
      and review_date is not null
      and affected is not null and length(trim(affected)) > 0
      and estimated_hours is not null
      and target_date is not null
      and productive_task_list_id is not null and length(trim(productive_task_list_id)) > 0
    )
  ),
  constraint work_items_shipped_docs check (
    item_type = 'fix'
    or status not in ('shipped', 'closed')
    or (documentation_url is not null and length(trim(documentation_url)) > 0)
  ),
  constraint work_items_hours_nonnegative check (
    estimated_hours is null or estimated_hours >= 0
  )
);

create index work_items_status_idx on public.work_items (status);
create index work_items_discipline_idx on public.work_items (discipline_id);
create index work_items_owner_idx on public.work_items (owner_id);
create index work_items_requester_idx on public.work_items (requester_name);

create trigger work_items_set_updated_at
before update on public.work_items
for each row execute function public.set_updated_at();

alter table public.people enable row level security;
alter table public.disciplines enable row level security;
alter table public.work_items enable row level security;

-- Internal workspace: everyone who can open the portal can see the work.
-- Google sign-in is the intended gate. Until that provider is enabled,
-- the publishable key can read and write these three tables.
create policy people_workspace on public.people
for all to anon, authenticated
using (true)
with check (true);

create policy disciplines_workspace on public.disciplines
for all to anon, authenticated
using (true)
with check (true);

create policy work_items_workspace on public.work_items
for all to anon, authenticated
using (true)
with check (true);

grant select, insert, update, delete on public.people to anon, authenticated;
grant select, insert, update, delete on public.disciplines to anon, authenticated;
grant select, insert, update, delete on public.work_items to anon, authenticated;

insert into public.people (id, name, role) values
  ('a1000000-0000-4000-8000-000000000001', 'Chelsea Drusch', 'discipline_lead'),
  ('a1000000-0000-4000-8000-000000000002', 'Raian Rith', 'discipline_lead'),
  ('a1000000-0000-4000-8000-000000000003', 'Laura Sheptoski', 'discipline_lead'),
  ('a1000000-0000-4000-8000-000000000004', 'Ana Paradis', 'discipline_lead'),
  ('a1000000-0000-4000-8000-000000000005', 'Alice Huntley', 'discipline_lead'),
  ('a1000000-0000-4000-8000-000000000006', 'Jo Phillip', 'discipline_lead'),
  ('a1000000-0000-4000-8000-000000000007', 'Frank Isca', 'discipline_lead'),
  ('a1000000-0000-4000-8000-000000000008', 'Kelly Wilhelme', 'discipline_lead'),
  ('a1000000-0000-4000-8000-000000000009', 'Nicole Mertes', 'coo');

insert into public.disciplines (name, slug, owner_id, sort_order) values
  ('Solutions Directory', 'solutions-directory', 'a1000000-0000-4000-8000-000000000001', 1),
  ('Data & Automation', 'data-automation', 'a1000000-0000-4000-8000-000000000002', 2),
  ('Productive & Workflow', 'productive-workflow', 'a1000000-0000-4000-8000-000000000003', 3),
  ('Web', 'web', 'a1000000-0000-4000-8000-000000000004', 4),
  ('Design', 'design', 'a1000000-0000-4000-8000-000000000005', 5),
  ('Content', 'content', 'a1000000-0000-4000-8000-000000000006', 6),
  ('Business Development', 'business-development', 'a1000000-0000-4000-8000-000000000007', 7),
  ('Marketing', 'marketing', 'a1000000-0000-4000-8000-000000000008', 8),
  ('Other', 'other', 'a1000000-0000-4000-8000-000000000009', 9);
