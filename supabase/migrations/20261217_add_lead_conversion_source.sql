-- Fix: add 'lead_conversion' to fl_clients source check constraint
-- The RPC fl_admin_convert_lead_to_client inserts source='lead_conversion'
-- but the original constraint only allowed chatbot/booking/referral/direct.
alter table public.fl_clients
  drop constraint if exists fl_clients_source_check;

alter table public.fl_clients
  add constraint fl_clients_source_check
  check (source in ('chatbot','booking','referral','direct','lead_conversion'));