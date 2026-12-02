-- ============================================================
-- Migration v7: charity shown on the landing page under "Why join".
-- Left empty until the organizers choose one, in which case the page
-- says "a charity to be announced". Safe to run more than once.
-- ============================================================

alter table public.app_settings add column if not exists charity_name text;
alter table public.app_settings add column if not exists charity_url text;
