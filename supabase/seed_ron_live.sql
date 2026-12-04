-- Enable live RON booking ONLY after:
-- 1) Florida DOS online notary registration is active
-- 2) Proof NST contract/account is ready (not simulator-only)
-- Prefer the /owner/ acknowledgment toggle when possible.

update public.business_settings
set value = 'true'::jsonb, updated_at = now()
where key = 'ron_live_enabled';
