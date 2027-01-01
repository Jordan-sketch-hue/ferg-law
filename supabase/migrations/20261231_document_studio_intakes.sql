-- Store guided Document Studio intake responses on the existing Supabase matter.
create table if not exists public.fl_document_intakes (
  id uuid primary key default gen_random_uuid(),
  matter_id uuid not null references public.fl_client_matters(id) on delete cascade,
  document_type text not null,
  jurisdiction text not null default 'Jamaica',
  payload jsonb not null default '{}'::jsonb,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.fl_document_intakes enable row level security;
create policy "document_intake_owner_read" on public.fl_document_intakes for select
  using (created_by = auth.uid());
create policy "document_intake_owner_insert" on public.fl_document_intakes for insert
  with check (created_by = auth.uid());
create policy "document_intake_service" on public.fl_document_intakes for all
  using (auth.role() = 'service_role');
