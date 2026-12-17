alter table public.work_items
  add column if not exists request_purpose text,
  add column if not exists app_area text,
  add column if not exists request_notes text,
  add column if not exists impact text;

alter table public.work_items drop constraint if exists work_items_request_purpose_known;

alter table public.work_items
  add constraint work_items_request_purpose_known
  check (
    request_purpose is null
    or request_purpose in (
      'Something broken / bug',
      'App upgrade / new feature',
      'Task not aligning',
      'Solution needs overview / content',
      'Package issue or change',
      'Request a new solution',
      'Proposal Builder',
      'Pricing / hours / sell',
      'Other'
    )
  );

alter table public.work_items drop constraint if exists work_items_app_area_known;

alter table public.work_items
  add constraint work_items_app_area_known
  check (
    app_area is null
    or app_area in (
      'Home',
      'Solutions Catalog',
      'Solutions Overview',
      'Package Builder',
      'Proposal Builder',
      'Admin / Vault',
      'Pricing',
      'Login / access',
      'Other',
      'Not sure'
    )
  );

alter table public.work_items drop constraint if exists work_items_active_details;

alter table public.work_items
  add constraint work_items_active_details check (
    item_type = 'fix'
    or status not in ('active', 'shipped', 'closed')
    or (
      request_purpose is not null
      and app_area is not null
      and request_notes is not null and length(trim(request_notes)) > 0
      and impact is not null and length(trim(impact)) > 0
      and owner_id is not null
      and review_date is not null
      and target_date is not null
    )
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
  );
