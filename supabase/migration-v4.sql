-- ============================================================
-- Migration v4: stop storing blood pressure monitor photographs.
--
-- Photos are now used only to read the numbers and are discarded. Nothing is
-- written to storage, so the column and the bucket policies are removed.
-- Safe to run more than once.
-- ============================================================

-- No photographs were ever stored, so this drops an empty column.
alter table public.bp_logs drop column if exists photo_path;

-- The private photo bucket is no longer used by the app.
drop policy if exists "bp_photos_insert_own" on storage.objects;
drop policy if exists "bp_photos_select_own" on storage.objects;

-- You may now delete the 'bp-photos' bucket from Storage in the dashboard.
