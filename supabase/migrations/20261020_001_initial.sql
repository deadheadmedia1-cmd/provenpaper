-- ProvenPaper initial schema (Milestone B/C)
-- Timezone: store UTC; display America/New_York in app layer.

create extension if not exists btree_gist;
create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Profiles & roles
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.staff_roles (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  role text not null check (role in ('owner', 'staff')),
  mfa_required boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Contacts
-- ---------------------------------------------------------------------------
create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.contact_channels (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid not null references public.contacts (id) on delete cascade,
  channel_type text not null check (channel_type in ('email', 'phone')),
  value text not null,
  is_primary boolean not null default false,
  verified_at timestamptz,
  unique (channel_type, value)
);

create index contact_channels_contact_idx on public.contact_channels (contact_id);

-- ---------------------------------------------------------------------------
-- Catalog
-- ---------------------------------------------------------------------------
create table public.services (
  code text primary key,
  name text not null,
  duration_minutes int not null default 60,
  buffer_before_minutes int not null default 0,
  buffer_after_minutes int not null default 15,
  requires_quote boolean not null default false,
  ron_gated boolean not null default false,
  active boolean not null default true
);

create table public.service_prices (
  id uuid primary key default gen_random_uuid(),
  service_code text not null references public.services (code),
  label text not null,
  amount_cents int not null,
  per_act boolean not null default true,
  active boolean not null default true
);

create table public.service_zones (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  active boolean not null default true
);

create table public.resources (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  timezone text not null default 'America/New_York',
  active boolean not null default true
);

create table public.availability_rules (
  id uuid primary key default gen_random_uuid(),
  resource_id uuid not null references public.resources (id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  start_local time not null,
  end_local time not null,
  check (start_local < end_local)
);

create table public.availability_exceptions (
  id uuid primary key default gen_random_uuid(),
  resource_id uuid not null references public.resources (id) on delete cascade,
  day date not null,
  is_closed boolean not null default true,
  start_local time,
  end_local time,
  note text,
  unique (resource_id, day)
);

-- ---------------------------------------------------------------------------
-- Reservations (source of truth for occupancy)
-- ---------------------------------------------------------------------------
create table public.reservations (
  id uuid primary key default gen_random_uuid(),
  resource_id uuid not null references public.resources (id),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null check (status in ('hold', 'confirmed', 'released', 'cancelled')),
  hold_expires_at timestamptz,
  created_at timestamptz not null default now(),
  check (starts_at < ends_at)
);

create index reservations_resource_range_idx
  on public.reservations (resource_id, starts_at, ends_at)
  where status in ('hold', 'confirmed');

alter table public.reservations
  add constraint reservations_no_overlap
  exclude using gist (
    resource_id with =,
    tstzrange(starts_at, ends_at, '[)') with &&
  )
  where (status in ('hold', 'confirmed'));

-- ---------------------------------------------------------------------------
-- Appointments
-- ---------------------------------------------------------------------------
create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  reservation_id uuid references public.reservations (id),
  service_code text not null references public.services (code),
  zone_name text,
  act_count int not null default 1 check (act_count between 1 and 20),
  status text not null check (status in (
    'requested', 'awaiting_review', 'awaiting_payment',
    'confirmed', 'cancelled', 'completed', 'no_show'
  )),
  booker_contact_id uuid references public.contacts (id),
  estimate_cents int,
  customer_timezone text default 'America/New_York',
  prep_notes text,
  owner_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.appointment_participants (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null references public.appointments (id) on delete cascade,
  contact_id uuid not null references public.contacts (id),
  role text not null check (role in ('booker', 'signer', 'witness', 'payer')),
  unique (appointment_id, contact_id, role)
);

create table public.appointment_events (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null references public.appointments (id) on delete cascade,
  event_type text not null,
  from_status text,
  to_status text,
  actor_user_id uuid references public.profiles (id),
  evidence text,
  created_at timestamptz not null default now()
);

create table public.inquiries (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid references public.contacts (id),
  service_code text references public.services (code),
  zone_name text,
  preferred_date date,
  preferred_time_local text,
  message text,
  source text default 'website',
  appointment_id uuid references public.appointments (id),
  created_at timestamptz not null default now()
);

create table public.quotes (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null references public.appointments (id) on delete cascade,
  status text not null default 'draft' check (status in ('draft', 'sent', 'accepted', 'void')),
  total_cents int not null default 0,
  currency text not null default 'usd',
  created_at timestamptz not null default now()
);

create table public.quote_items (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references public.quotes (id) on delete cascade,
  label text not null,
  amount_cents int not null,
  quantity int not null default 1
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid references public.appointments (id),
  quote_id uuid references public.quotes (id),
  provider text not null default 'stripe',
  provider_ref text,
  amount_cents int not null,
  status text not null check (status in ('pending', 'paid', 'failed', 'refunded', 'disabled')),
  raw_event_id text,
  created_at timestamptz not null default now()
);

create table public.refunds (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments (id),
  amount_cents int not null,
  reason text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- RON stubs (gated)
-- ---------------------------------------------------------------------------
create table public.ron_sessions (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null unique references public.appointments (id) on delete cascade,
  status text not null default 'unavailable' check (status in (
    'unavailable', 'preparing', 'ready', 'completed', 'failed'
  )),
  created_at timestamptz not null default now()
);

create table public.provider_transaction_references (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null references public.appointments (id) on delete cascade,
  provider_name text not null,
  external_ref text not null,
  access_url_encrypted text,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now()
);

create table public.participant_access_grants (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null references public.appointments (id) on delete cascade,
  contact_id uuid references public.contacts (id),
  token_hash text not null unique,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Marketing / consent / notifications
-- ---------------------------------------------------------------------------
create table public.marketing_subscriptions (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  status text not null check (status in ('pending', 'confirmed', 'unsubscribed')),
  confirm_token_hash text,
  unsubscribe_token_hash text not null,
  source text default 'website',
  confirmed_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.consent_events (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  consent_version text not null,
  action text not null check (action in ('opt_in_request', 'confirmed', 'unsubscribe', 'suppress')),
  source text,
  ip inet,
  user_agent text,
  created_at timestamptz not null default now()
);

create table public.suppression_entries (
  email text primary key,
  reason text,
  created_at timestamptz not null default now()
);

create table public.notification_jobs (
  id uuid primary key default gen_random_uuid(),
  template_key text not null,
  to_email text not null,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in (
    'pending', 'processing', 'sent', 'failed', 'cancelled'
  )),
  attempts int not null default 0,
  last_error text,
  scheduled_for timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table public.notification_deliveries (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.notification_jobs (id) on delete cascade,
  provider_message_id text,
  status text not null,
  response jsonb,
  created_at timestamptz not null default now()
);

create table public.audit_events (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid,
  action text not null,
  entity_type text,
  entity_id text,
  meta jsonb,
  created_at timestamptz not null default now()
);

create table public.business_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Seed
-- ---------------------------------------------------------------------------
insert into public.services (code, name, duration_minutes, buffer_before_minutes, buffer_after_minutes, requires_quote, ron_gated) values
  ('mobile', 'Mobile notarization', 60, 30, 15, false, false),
  ('online', 'Remote online notarization', 45, 0, 10, false, true),
  ('loan', 'Loan signing', 90, 30, 20, true, false),
  ('care', 'Hospital & senior care', 75, 30, 20, true, false);

insert into public.service_prices (service_code, label, amount_cents, per_act) values
  ('mobile', 'Notarial act (in person)', 1000, true),
  ('online', 'Notarial act (online)', 2500, true),
  ('loan', 'Loan signing starting package (local)', 17500, false),
  ('care', 'Facility visit starting total (local)', 8500, false),
  ('care', 'Additional notarial act (in person)', 1000, true);

insert into public.service_zones (name) values
  ('Orlando'), ('Winter Park'), ('Lake Mary'),
  ('Kissimmee'), ('Winter Garden'), ('Oviedo');

insert into public.resources (id, name) values
  ('11111111-1111-1111-1111-111111111111', 'Primary notary');

-- Mon–Fri 9:00–17:00 Eastern wall times (interpreted in app)
insert into public.availability_rules (resource_id, weekday, start_local, end_local)
select '11111111-1111-1111-1111-111111111111', d, '09:00', '17:00'
from generate_series(1, 5) as d;

insert into public.business_settings (key, value) values
  ('ron_live_enabled', 'false'::jsonb),
  ('stripe_live_charging', 'false'::jsonb),
  ('hold_minutes', '15'::jsonb),
  ('min_notice_hours', '4'::jsonb),
  ('booking_horizon_days', '45'::jsonb),
  ('consent_version', '"2026-10-20"'::jsonb),
  ('timezone', '"America/New_York"'::jsonb);

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.is_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.staff_roles
    where user_id = auth.uid() and role in ('owner', 'staff')
  );
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', ''));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.staff_roles enable row level security;
alter table public.contacts enable row level security;
alter table public.contact_channels enable row level security;
alter table public.services enable row level security;
alter table public.service_prices enable row level security;
alter table public.service_zones enable row level security;
alter table public.resources enable row level security;
alter table public.availability_rules enable row level security;
alter table public.availability_exceptions enable row level security;
alter table public.reservations enable row level security;
alter table public.appointments enable row level security;
alter table public.appointment_participants enable row level security;
alter table public.appointment_events enable row level security;
alter table public.inquiries enable row level security;
alter table public.quotes enable row level security;
alter table public.quote_items enable row level security;
alter table public.payments enable row level security;
alter table public.refunds enable row level security;
alter table public.ron_sessions enable row level security;
alter table public.provider_transaction_references enable row level security;
alter table public.participant_access_grants enable row level security;
alter table public.marketing_subscriptions enable row level security;
alter table public.consent_events enable row level security;
alter table public.suppression_entries enable row level security;
alter table public.notification_jobs enable row level security;
alter table public.notification_deliveries enable row level security;
alter table public.audit_events enable row level security;
alter table public.business_settings enable row level security;

-- Public read for catalog
create policy services_public_read on public.services for select using (active);
create policy prices_public_read on public.service_prices for select using (active);
create policy zones_public_read on public.service_zones for select using (active);
create policy settings_public_read on public.business_settings for select
  using (key in ('ron_live_enabled', 'consent_version', 'timezone'));

-- Owner full access
create policy owner_all_profiles on public.profiles for all using (public.is_owner());
create policy owner_all_staff on public.staff_roles for all using (public.is_owner());
create policy owner_all_contacts on public.contacts for all using (public.is_owner());
create policy owner_all_channels on public.contact_channels for all using (public.is_owner());
create policy owner_all_resources on public.resources for all using (public.is_owner());
create policy owner_all_rules on public.availability_rules for all using (public.is_owner());
create policy owner_all_exceptions on public.availability_exceptions for all using (public.is_owner());
create policy owner_all_reservations on public.reservations for all using (public.is_owner());
create policy owner_all_appointments on public.appointments for all using (public.is_owner());
create policy owner_all_participants on public.appointment_participants for all using (public.is_owner());
create policy owner_all_appt_events on public.appointment_events for all using (public.is_owner());
create policy owner_all_inquiries on public.inquiries for all using (public.is_owner());
create policy owner_all_quotes on public.quotes for all using (public.is_owner());
create policy owner_all_quote_items on public.quote_items for all using (public.is_owner());
create policy owner_all_payments on public.payments for all using (public.is_owner());
create policy owner_all_refunds on public.refunds for all using (public.is_owner());
create policy owner_all_ron on public.ron_sessions for all using (public.is_owner());
create policy owner_all_provider_refs on public.provider_transaction_references for all using (public.is_owner());
create policy owner_all_grants on public.participant_access_grants for all using (public.is_owner());
create policy owner_all_marketing on public.marketing_subscriptions for all using (public.is_owner());
create policy owner_all_consent on public.consent_events for all using (public.is_owner());
create policy owner_all_suppression on public.suppression_entries for all using (public.is_owner());
create policy owner_all_jobs on public.notification_jobs for all using (public.is_owner());
create policy owner_all_deliveries on public.notification_deliveries for all using (public.is_owner());
create policy owner_all_audit on public.audit_events for all using (public.is_owner());
create policy owner_all_settings on public.business_settings for all using (public.is_owner());

-- Authenticated users read own profile
create policy profiles_self_read on public.profiles for select using (auth.uid() = id);
create policy profiles_self_update on public.profiles for update using (auth.uid() = id);
