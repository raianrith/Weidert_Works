-- Michelle Reindl leads HR and Finance. She claims the record on first sign-in.

insert into public.people (name, role, active)
select 'Michelle Reindl', 'discipline_lead', true
where not exists (
  select 1 from public.people where lower(trim(name)) = 'michelle reindl'
);

update public.people
set role = 'discipline_lead', active = true
where lower(trim(name)) = 'michelle reindl';

insert into public.disciplines (name, slug, owner_id, sort_order)
select 'Finance', 'finance', id, 0
from public.people
where lower(trim(name)) = 'michelle reindl'
limit 1
on conflict (slug) do update
set name = excluded.name,
    owner_id = excluded.owner_id;

insert into public.disciplines (name, slug, owner_id, sort_order)
select 'HR', 'hr', id, 0
from public.people
where lower(trim(name)) = 'michelle reindl'
limit 1
on conflict (slug) do update
set name = excluded.name,
    owner_id = excluded.owner_id;

update public.disciplines as discipline
set sort_order = ordered.position
from (
  select id, row_number() over (order by name) as position
  from public.disciplines
) as ordered
where discipline.id = ordered.id;
