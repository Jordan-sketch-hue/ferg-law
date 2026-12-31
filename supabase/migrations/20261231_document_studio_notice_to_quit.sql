-- Document Studio: add the Notice to Quit workflow to the main Supabase matter system.
-- This is additive and does not alter existing production data.

alter table public.fl_client_matters
  drop constraint if exists fl_client_matters_workflow_type_check;

alter table public.fl_client_matters
  add constraint fl_client_matters_workflow_type_check
  check (workflow_type in (
    'property_purchase','property_sale','lease_agreement','title_search',
    'transfer','power_of_attorney','power_of_attorney_limited','lost_title',
    'first_registration','adverse_possession','subdivision','will_drafting',
    'probate','letters_of_administration','resealing','transmission_of_title',
    'non_contentious_divorce','notice_to_quit','general'
  ));

insert into public.fl_workflow_templates (type, name, phases)
values (
  'notice_to_quit',
  'Notice to Quit',
  '[{"order":1,"name":"Guided intake","milestones":["Landlord or owner details received","Tenant details received","Property address received","Reason for notice received"]},{"order":2,"name":"Review","milestones":["AI gap check completed","Lawyer review requested","Required corrections resolved"]},{"order":3,"name":"Delivery","milestones":["Approved output prepared","Client delivery confirmed","Matter audit completed"]}]'::jsonb
)
on conflict (type) do update set name = excluded.name, phases = excluded.phases;
