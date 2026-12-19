alter table public.fl_client_kyc
  add column if not exists email_1 text,
  add column if not exists email_2 text,
  add column if not exists client_role text,
  add column if not exists entity_email text,
  add column if not exists entity_chairman jsonb,
  add column if not exists signatory_name text,
  add column if not exists signature_capacity text,
  add column if not exists signing_entity_name text;
