-- Allow opening a matter for a client who has no portal account yet.
-- Creates matter with client_id=null; invite is sent by the app layer.

create or replace function public.fl_admin_cms_open_matter(
  p_token text, p_client_id uuid default null,
  p_workflow_type text default 'property_purchase',
  p_title text default null, p_client_name text default null, p_client_email text default null
)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_client_id uuid := p_client_id;
begin
  if not public.fl_is_admin(p_token) then raise exception 'unauthorized'; end if;

  -- Try to resolve portal account by email when no client_id supplied
  if v_client_id is null and p_client_email is not null then
    select id into v_client_id
    from auth.users
    where email = lower(trim(p_client_email))
    limit 1;
    -- No portal account found — proceed with null client_id (matter created as "pending invite")
  end if;

  -- Create matter regardless of whether client has a portal account
  return public.fl_open_matter(v_client_id, p_workflow_type, p_title, p_client_name, p_client_email);
end; $$;

revoke all on function public.fl_admin_cms_open_matter(text, uuid, text, text, text, text) from public;
grant execute on function public.fl_admin_cms_open_matter(text, uuid, text, text, text, text) to anon, authenticated;
