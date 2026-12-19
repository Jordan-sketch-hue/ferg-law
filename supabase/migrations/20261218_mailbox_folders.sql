alter table public.fl_inbound_emails add column if not exists deleted_at timestamptz;
alter table public.fl_email_log add column if not exists deleted_at timestamptz;
alter table public.fl_email_log add column if not exists cc text;
alter table public.fl_email_log add column if not exists bcc text;

create table if not exists public.fl_mail_drafts (
  id uuid primary key default gen_random_uuid(),
  to_email text not null default '',
  cc text not null default '',
  bcc text not null default '',
  subject text not null default '',
  body text not null default '',
  updated_at timestamptz not null default now()
);
-- Service role only: no policies on purpose.
alter table public.fl_mail_drafts enable row level security;
revoke all on public.fl_mail_drafts from anon, authenticated;
