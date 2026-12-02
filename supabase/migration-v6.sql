-- ============================================================
-- Migration v6: subspecialty, chosen from a list that depends on the
-- participant's position (Physician -> Nephrology, Nurse -> Dialysis, etc).
-- Safe to run more than once.
-- ============================================================

alter table public.profiles add column if not exists specialty text;
