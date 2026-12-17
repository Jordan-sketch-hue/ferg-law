-- CONSOLIDATED FIX — Run in Supabase SQL Editor (project ibtadbwtrxglujkzqofs)
-- Idempotent — safe to re-run even if some parts are already applied.

-- 1. Fix fl_clients source constraint
alter table public.fl_clients drop constraint if exists fl_clients_source_check;
alter table public.fl_clients add constraint fl_clients_source_check
  check (source in ('chatbot','booking','referral','direct','lead_conversion'));

-- 2. Fix fl_admin_convert_lead_to_client (uses fl_leads→ferguson_leads + source)
create or replace function public.fl_admin_convert_lead_to_client(p_token text, p_lead_id uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_lead record; v_cid uuid;
begin
  if not public.fl_is_admin(p_token) then raise exception 'unauthorized'; end if;
  select * into v_lead from public.ferguson_leads where id = p_lead_id;
  if not found then raise exception 'lead not found'; end if;
  if v_lead.email is not null then
    select id into v_cid from public.fl_clients where email = v_lead.email limit 1;
  end if;
  if v_cid is null and v_lead.phone is not null then
    select id into v_cid from public.fl_clients where phone = v_lead.phone limit 1;
  end if;
  if v_cid is not null then
    update public.fl_clients set
      name = coalesce(nullif(v_lead.name,''), name),
      email = coalesce(v_lead.email, email),
      phone = coalesce(v_lead.phone, phone),
      status = 'active'
    where id = v_cid;
  else
    insert into public.fl_clients (name, email, phone, status, source)
    values (v_lead.name, v_lead.email, v_lead.phone, 'active', 'lead_conversion')
    returning id into v_cid;
  end if;
  update public.ferguson_leads set status = 'closed' where id = p_lead_id;
  return v_cid;
end; $$;
revoke all on function public.fl_admin_convert_lead_to_client(text, uuid) from public;
grant execute on function public.fl_admin_convert_lead_to_client(text, uuid) to anon, authenticated;

-- 3. Expand workflow_type constraint (3 → 18 values)
alter table public.fl_client_matters drop constraint if exists fl_client_matters_workflow_type_check;
alter table public.fl_client_matters add constraint fl_client_matters_workflow_type_check
  check (workflow_type in (
    'property_purchase','property_sale','lease_agreement','title_search',
    'transfer','power_of_attorney','power_of_attorney_limited','lost_title',
    'first_registration','adverse_possession','subdivision','will_drafting',
    'probate','letters_of_administration','resealing','transmission_of_title',
    'non_contentious_divorce','general'
  ));

-- 4. Fix fl_admin_cms_open_matter: 4-param → 6-param (dashboard sends 6)
drop function if exists public.fl_admin_cms_open_matter(text, uuid, text, text);
create or replace function public.fl_admin_cms_open_matter(
  p_token text, p_client_id uuid default null,
  p_workflow_type text default 'property_purchase',
  p_title text default null, p_client_name text default null, p_client_email text default null
)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_client_id uuid := p_client_id;
begin
  if not public.fl_is_admin(p_token) then raise exception 'unauthorized'; end if;
  if v_client_id is null and p_client_email is not null then
    select id into v_client_id from auth.users where email = lower(trim(p_client_email)) limit 1;
  end if;
  if v_client_id is null then
    raise exception 'Client not found. Invite the client to create a portal account first, then open their matter.';
  end if;
  return public.fl_open_matter(v_client_id, p_workflow_type, p_title);
end; $$;
revoke all on function public.fl_admin_cms_open_matter(text, uuid, text, text, text, text) from public;
grant execute on function public.fl_admin_cms_open_matter(text, uuid, text, text, text, text) to anon, authenticated;
