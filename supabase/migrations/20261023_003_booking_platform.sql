-- Phase 2: service public status, booking intake, extra appointment
-- statuses, evening/weekend hours.
--
-- Safe to run: does not drop customer tables or appointments.
-- Advisor may flag UPDATE/DELETE — every write is scoped:
--   services     → only rows whose public_status is still null
--   inquiries    → only rows whose request_kind is still null
--   reservations → only holds that already expired
--   availability_rules → only the single launch calendar resource
--   appointments status check → replaced to ADD statuses, existing rows kept

-- ---------------------------------------------------------------------------
-- Services: public honesty status
-- ---------------------------------------------------------------------------
alter table public.services
  add column if not exists public_status text;

update public.services
set public_status = case code
  when 'mobile' then 'active'
  when 'online' then 'registration_pending'
  when 'loan' then 'in_training'
  when 'care' then 'active'
  else coalesce(public_status, 'coming_soon')
end
where public_status is null;

alter table public.services
  alter column public_status set default 'coming_soon';

alter table public.services
  alter column public_status set not null;

alter table public.services
  drop constraint if exists services_public_status_check;

alter table public.services
  add constraint services_public_status_check
  check (public_status in (
    'active',
    'coming_soon',
    'in_training',
    'registration_pending',
    'temporarily_unavailable',
    'disabled'
  ));

create table if not exists public.service_status_events (
  id uuid primary key default gen_random_uuid(),
  service_code text not null references public.services (code),
  from_status text,
  to_status text not null,
  actor_user_id uuid references public.profiles (id),
  note text,
  created_at timestamptz not null default now()
);

alter table public.service_status_events enable row level security;

drop policy if exists owner_all_service_status_events on public.service_status_events;
create policy owner_all_service_status_events
  on public.service_status_events
  for all
  using (public.is_owner());

-- ---------------------------------------------------------------------------
-- Appointments: extra lifecycle values (existing rows unchanged)
-- ---------------------------------------------------------------------------
alter table public.appointments
  drop constraint if exists appointments_status_check;

alter table public.appointments
  add constraint appointments_status_check
  check (status in (
    'requested',
    'awaiting_review',
    'awaiting_payment',
    'quote_sent',
    'awaiting_acceptance',
    'in_progress',
    'confirmed',
    'cancelled',
    'completed',
    'no_show',
    'expired',
    'declined'
  ));

-- ---------------------------------------------------------------------------
-- Inquiries: path + structured intake
-- ---------------------------------------------------------------------------
alter table public.inquiries
  add column if not exists request_kind text;

update public.inquiries
set request_kind = 'scheduled'
where request_kind is null;

alter table public.inquiries
  alter column request_kind set default 'scheduled';

alter table public.inquiries
  alter column request_kind set not null;

alter table public.inquiries
  drop constraint if exists inquiries_request_kind_check;

alter table public.inquiries
  add constraint inquiries_request_kind_check
  check (request_kind in ('scheduled', 'urgent', 'custom_quote'));

alter table public.inquiries
  add column if not exists intake jsonb;

-- ---------------------------------------------------------------------------
-- Availability: weekday evenings + weekends (America/New_York local times)
-- ---------------------------------------------------------------------------
delete from public.availability_rules
where resource_id = '11111111-1111-1111-1111-111111111111'
  and weekday between 0 and 6;

insert into public.availability_rules (resource_id, weekday, start_local, end_local)
select '11111111-1111-1111-1111-111111111111', d, '18:00', '21:00'
from generate_series(1, 5) as d;

insert into public.availability_rules (resource_id, weekday, start_local, end_local)
values
  ('11111111-1111-1111-1111-111111111111', 0, '09:00', '17:00'),
  ('11111111-1111-1111-1111-111111111111', 6, '09:00', '17:00');

insert into public.business_settings (key, value)
values ('max_appointments_per_day', '0'::jsonb)
on conflict (key) do nothing;

-- Release any holds that already expired so they no longer block GiST exclusion.
update public.reservations
set status = 'released'
where status = 'hold'
  and hold_expires_at is not null
  and hold_expires_at <= now();
