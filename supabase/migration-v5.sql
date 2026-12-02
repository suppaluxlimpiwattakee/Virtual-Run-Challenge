-- ============================================================
-- Migration v5: split the name into parts, and record city and state
-- separately instead of one free text location.
-- Safe to run more than once.
-- ============================================================

alter table public.profiles add column if not exists first_name text;
alter table public.profiles add column if not exists middle_name text;
alter table public.profiles add column if not exists last_name text;
alter table public.profiles add column if not exists city text;
alter table public.profiles add column if not exists state text;

-- full_name and location are kept and filled automatically from the parts, so
-- the admin table, exports and the raffle reveal keep working unchanged.

-- Backfill the new columns for anyone who registered before this change.
update public.profiles
set first_name = coalesce(first_name, split_part(full_name, ' ', 1)),
    last_name = coalesce(
      last_name,
      nullif(substring(full_name from position(' ' in full_name) + 1), '')
    )
where full_name is not null and first_name is null;

update public.profiles
set city = coalesce(city, nullif(split_part(location, ',', 1), '')),
    state = coalesce(state, nullif(btrim(split_part(location, ',', 2)), ''))
where location is not null and city is null;
