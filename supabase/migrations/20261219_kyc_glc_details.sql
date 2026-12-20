alter table public.fl_client_kyc add column if not exists glc_details jsonb not null default '{}'::jsonb;
