-- Area and role menus follow name order.

update public.disciplines as discipline
set sort_order = ordered.position
from (
  select id, row_number() over (order by name) as position
  from public.disciplines
) as ordered
where discipline.id = ordered.id;

update public.roles as role
set sort_order = ordered.position
from (
  select slug, row_number() over (order by name) as position
  from public.roles
) as ordered
where role.slug = ordered.slug;
