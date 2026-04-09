-- ============================================================
-- Migration 004: Myk sletting (soft delete) for objekter
-- Kjør dette i Supabase SQL Editor
-- ============================================================

alter table objekter add column if not exists deleted_at timestamptz;

-- Indeks for effektiv filtrering på slettede objekter
create index if not exists objekter_deleted_at_idx on objekter(deleted_at)
  where deleted_at is not null;
