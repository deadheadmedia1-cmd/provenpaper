-- Phase 3: itemized price categories and quote metadata.
-- Additive only. Does not drop customer tables or appointments.
--
-- Advisor may flag UPDATE — every write is scoped:
--   service_prices → only rows whose category is still null
--   quotes         → no bulk rewrite of customer rows

alter table public.service_prices
  add column if not exists category text;

update public.service_prices
set category = case
  when label ilike '%notarial%' then 'notarial'
  when label ilike '%print%' then 'printing'
  when label ilike '%travel%' then 'travel'
  when label ilike '%wait%' or label ilike '%time%' then 'time'
  when label ilike '%package%' or label ilike '%facility%' or label ilike '%coord%'
    then 'coordination'
  else 'other'
end
where category is null;

alter table public.service_prices
  alter column category set default 'other';

alter table public.service_prices
  alter column category set not null;

alter table public.service_prices
  drop constraint if exists service_prices_category_check;

alter table public.service_prices
  add constraint service_prices_category_check
  check (category in (
    'notarial',
    'travel',
    'printing',
    'coordination',
    'time',
    'other'
  ));

alter table public.quotes
  add column if not exists note text;

alter table public.quotes
  add column if not exists sent_at timestamptz;

alter table public.quotes
  add column if not exists responded_at timestamptz;

alter table public.quote_items
  add column if not exists category text;

update public.quote_items
set category = coalesce(category, 'other')
where category is null;

alter table public.quote_items
  alter column category set default 'other';
