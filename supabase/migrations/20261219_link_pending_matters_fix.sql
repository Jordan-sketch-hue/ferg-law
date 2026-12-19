-- Portal-less matters (client_id null) must link on invited signup; only the server may call this.
do $$ declare d text; begin
  select pg_get_functiondef('public.fl_link_pending_matters(uuid,text)'::regprocedure) into d;
  execute replace(d, 'and client_id != p_user_id;' || E'\n\n  get diagnostics', 'and client_id is distinct from p_user_id;' || E'\n\n  get diagnostics');
end $$;
revoke all on function public.fl_link_pending_matters(uuid,text) from public, anon, authenticated;
grant execute on function public.fl_link_pending_matters(uuid,text) to service_role;
