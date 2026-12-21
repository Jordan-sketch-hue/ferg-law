-- KYC and transaction records must survive client deletion for seven years (POCA; GLC AML Guidance).
create table if not exists public.fl_aml_retention (
  id uuid primary key default gen_random_uuid(),
  client_id uuid,            -- deliberately no foreign key: the login is deleted, this record stays
  client_email text not null,
  record jsonb not null,
  file_paths text[] not null default '{}',
  relationship_ended_at timestamptz not null default now(),
  retain_until date not null
);
-- RLS with no policies: only the server's service role can read or write.
alter table public.fl_aml_retention enable row level security;
