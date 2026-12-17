-- Fix fl_admin_convert_lead_to_client:
-- 1. Wrong table name: used fl_leads instead of ferguson_leads
-- 2. Invalid source value: 'lead_conversion' not in fl_clients_source_check constraint

-- Fix constraint first
alter table public.fl_clients
  drop constraint if exists fl_clients_source_check;
alter table public.fl_clients
  add constraint fl_clients_source_check
  check (source in ('chatbot','booking','referral','direct','lead_conversion'));

-- Rewrite RPC with correct table name (ferguson_leads, not fl_leads)
create or replace function public.fl_admin_convert_lead_to_client(
  p_token  text,
  p_lead_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_lead  record;
  v_cid   uuid;
begin
  if not public.fl_is_admin(p_token) then
    raise exception 'unauthorized';
  end if;

  select * into v_lead from public.ferguson_leads where id = p_lead_id;
  if not found then
    raise exception 'lead not found';
  end if;

  -- Upsert client record (match on email or phone)
  if v_lead.email is not null then
    select id into v_cid from public.fl_clients where email = v_lead.email limit 1;
  end if;
  if v_cid is null and v_lead.phone is not null then
    select id into v_cid from public.fl_clients where phone = v_lead.phone limit 1;
  end if;

  if v_cid is not null then
    update public.fl_clients set
      name   = coalesce(nullif(v_lead.name,''), name),
      email  = coalesce(v_lead.email, email),
      phone  = coalesce(v_lead.phone, phone),
      status = 'active'
    where id = v_cid;
  else
    insert into public.fl_clients (name, email, phone, status, source)
    values (v_lead.name, v_lead.email, v_lead.phone, 'active', 'lead_conversion')
    returning id into v_cid;
  end if;

  -- Archive the lead
  update public.ferguson_leads set status = 'closed' where id = p_lead_id;

  return v_cid;
end;
$$;

revoke all on function public.fl_admin_convert_lead_to_client(text, uuid) from public;
grant execute on function public.fl_admin_convert_lead_to_client(text, uuid) to anon, authenticated;