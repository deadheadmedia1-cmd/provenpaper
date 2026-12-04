-- ProvenPaper: promote an Auth user to owner
-- Run in Supabase → SQL Editor AFTER after creating the user (Step 2 below).
--
-- 1) Find your user id:
--    select id, email from auth.users order by created_at desc;
--
-- 2) Paste that UUID below and run this block:

insert into public.staff_roles (user_id, role, mfa_required)
values ('d908e917-72f5-4f3d-8c74-3aa47708cfc3', 'owner', true)
on conflict (user_id) do update
set role = excluded.role,
    mfa_required = excluded.mfa_required;

-- Optional check:
-- select p.email, s.role, s.mfa_required
-- from public.staff_roles s
-- join public.profiles p on p.id = s.user_id;
