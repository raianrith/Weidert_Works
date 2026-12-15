update public.people
set name = case id
  when 'a1000000-0000-4000-8000-000000000001' then 'Chelsea Drusch'
  when 'a1000000-0000-4000-8000-000000000002' then 'Raian Rith'
  when 'a1000000-0000-4000-8000-000000000003' then 'Laura Sheptoski'
  when 'a1000000-0000-4000-8000-000000000004' then 'Ana Paradis'
  when 'a1000000-0000-4000-8000-000000000005' then 'Alice Huntley'
  when 'a1000000-0000-4000-8000-000000000006' then 'Jo Phillip'
  when 'a1000000-0000-4000-8000-000000000007' then 'Frank Isca'
  when 'a1000000-0000-4000-8000-000000000008' then 'Kelly Wilhelme'
  when 'a1000000-0000-4000-8000-000000000009' then 'Nicole Mertes'
  else name
end
where id in (
  'a1000000-0000-4000-8000-000000000001',
  'a1000000-0000-4000-8000-000000000002',
  'a1000000-0000-4000-8000-000000000003',
  'a1000000-0000-4000-8000-000000000004',
  'a1000000-0000-4000-8000-000000000005',
  'a1000000-0000-4000-8000-000000000006',
  'a1000000-0000-4000-8000-000000000007',
  'a1000000-0000-4000-8000-000000000008',
  'a1000000-0000-4000-8000-000000000009'
);

update public.work_items
set requester_name = case requester_name
  when 'Chelsea' then 'Chelsea Drusch'
  when 'Raian' then 'Raian Rith'
  when 'Laura' then 'Laura Sheptoski'
  when 'Ana' then 'Ana Paradis'
  when 'Alice' then 'Alice Huntley'
  when 'Jo' then 'Jo Phillip'
  when 'Frank' then 'Frank Isca'
  when 'Kelly' then 'Kelly Wilhelme'
  when 'COO / Integrator' then 'Nicole Mertes'
  else requester_name
end
where requester_name in (
  'Chelsea', 'Raian', 'Laura', 'Ana', 'Alice', 'Jo', 'Frank', 'Kelly', 'COO / Integrator'
);
