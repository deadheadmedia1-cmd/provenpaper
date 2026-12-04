-- Phase 5: customer reschedule/cancel fields + business-account architecture.
-- Additive only. Business accounts stay flagged off until the owner enables them.

alter table public.appointments
  add column if not exists reschedule_count int not null default 0;

alter table public.appointments
  add column if not exists cancelled_by text;

alter table public.appointments
  drop constraint if exists appointments_cancelled_by_check;

alter table public.appointments
  add constraint appointments_cancelled_by_check
  check (cancelled_by is null or cancelled_by in ('customer', 'owner', 'system'));

create table if not exists public.reschedule_requests (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null references public.appointments (id) on delete cascade,
  from_reservation_id uuid references public.reservations (id),
  to_reservation_id uuid references public.reservations (id),
  requested_starts_at timestamptz not null,
  requested_ends_at timestamptz not null,
  status text not null default 'applied'
    check (status in ('pending', 'applied', 'rejected')),
  note text,
  created_at timestamptz not null default now()
);

create index if not exists reschedule_requests_appt_idx
  on public.reschedule_requests (appointment_id, created_at desc);

create table if not exists public.business_accounts (
  id uuid primary key default gen_random_uuid(),
  legal_name text not null,
  display_name text,
  billing_email text,
  status text not null default 'disabled'
    check (status in ('disabled', 'pending', 'active', 'suspended')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.business_account_members (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.business_accounts (id) on delete cascade,
  contact_id uuid not null references public.contacts (id) on delete cascade,
  role text not null default 'booker'
    check (role in ('admin', 'booker', 'billing')),
  unique (account_id, contact_id)
);

alter table public.appointments
  add column if not exists business_account_id uuid
  references public.business_accounts (id);

alter table public.reschedule_requests enable row level security;
alter table public.business_accounts enable row level security;
alter table public.business_account_members enable row level security;

drop policy if exists owner_all_reschedule_requests on public.reschedule_requests;
create policy owner_all_reschedule_requests
  on public.reschedule_requests for all using (public.is_owner());

drop policy if exists owner_all_business_accounts on public.business_accounts;
create policy owner_all_business_accounts
  on public.business_accounts for all using (public.is_owner());

drop policy if exists owner_all_business_account_members on public.business_account_members;
create policy owner_all_business_account_members
  on public.business_account_members for all using (public.is_owner());

insert into public.business_settings (key, value) values
  ('business_accounts_enabled', 'false'::jsonb),
  ('customer_reschedule_enabled', 'true'::jsonb),
  ('max_customer_reschedules', '3'::jsonb)
on conflict (key) do nothing;
