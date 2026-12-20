create table if not exists public.fl_kyc_office_reviews (
  client_id uuid primary key,
  checks jsonb not null default '{}'::jsonb,
  reviewed_by text not null default '',
  review_date date,
  updated_at timestamptz not null default now()
);
-- RLS with no policies: only the server's service role can read or write.
alter table public.fl_kyc_office_reviews enable row level security;
