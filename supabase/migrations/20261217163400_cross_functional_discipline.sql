-- An area for work that is not owned by one discipline.

insert into public.disciplines (name, slug, owner_id, sort_order)
values (
  'Cross-functional',
  'cross-functional',
  (select id from public.people where lower(name) = 'nicole mertes' limit 1),
  0
)
on conflict (slug) do nothing;
