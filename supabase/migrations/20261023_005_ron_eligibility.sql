-- Phase 4: RON eligibility review before a hosted Proof session.
-- Additive only. Does not drop appointments, quotes, or session URLs.

alter table public.ron_sessions
  add column if not exists eligibility_status text;

update public.ron_sessions
set eligibility_status = 'pending'
where eligibility_status is null;

alter table public.ron_sessions
  alter column eligibility_status set default 'pending';

alter table public.ron_sessions
  alter column eligibility_status set not null;

alter table public.ron_sessions
  drop constraint if exists ron_sessions_eligibility_status_check;

alter table public.ron_sessions
  add constraint ron_sessions_eligibility_status_check
  check (eligibility_status in ('pending', 'eligible', 'ineligible'));

alter table public.ron_sessions
  add column if not exists eligibility_note text;

alter table public.ron_sessions
  add column if not exists eligibility_reviewed_at timestamptz;

-- Online jobs always need an itemized quote before a Proof session.
update public.services
set requires_quote = true
where code = 'online'
  and requires_quote is distinct from true;
