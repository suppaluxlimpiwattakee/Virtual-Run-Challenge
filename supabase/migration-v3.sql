-- ============================================================
-- Migration v3: explicit consent step with an audit record.
-- Safe to run more than once.
-- ============================================================

-- One row per consent decision. Keyed to auth.users because consent is given
-- BEFORE the participant profile exists. Append-only in practice: a withdrawal
-- or a re-consent to a new document version adds a new row rather than
-- overwriting, so the audit trail stays intact.
create table if not exists public.consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  consent_version text not null,
  challenge_consent boolean not null,
  research_consent boolean not null,
  user_agent text,
  consented_at timestamptz not null default now()
);

create index if not exists consents_user on public.consents (user_id, consented_at desc);

alter table public.consents enable row level security;

drop policy if exists "consents_select_own" on public.consents;
create policy "consents_select_own" on public.consents
  for select using (auth.uid() = user_id or public.is_admin());

-- Inserts go through the server (service role) so the recorded timestamp and
-- document version cannot be forged by the client.

-- Mirror of the latest decision on the profile, for convenient joins.
alter table public.profiles add column if not exists consent_version text;
