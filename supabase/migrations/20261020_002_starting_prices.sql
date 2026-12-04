-- Published starting appointment totals for loan + facility packages.
-- Notarial acts remain separately itemized (statutory caps).

update public.service_prices
set active = false
where service_code in ('loan', 'care') and active = true;

insert into public.service_prices (service_code, label, amount_cents, per_act, active) values
  ('loan', 'Loan signing starting package (local)', 17500, false, true),
  ('care', 'Facility visit starting total (local)', 8500, false, true),
  ('care', 'Additional notarial act (in person)', 1000, true, true);
