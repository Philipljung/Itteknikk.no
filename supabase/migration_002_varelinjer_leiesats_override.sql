-- ============================================================
-- Migration 002: Varelinjer per objekt + leiesats_override
-- Kjør dette i Supabase SQL Editor
-- ============================================================

-- Legg til leiesats_override på objekter (null = bruk kundens sats)
alter table objekter add column if not exists leiesats_override numeric(5,2);

-- Ny tabell: varelinjer (merknader/linjeposter per objekt)
create table if not exists varelinjer (
  id uuid primary key default gen_random_uuid(),
  objekt_id uuid not null references objekter(id) on delete cascade,
  beskrivelse text not null default '',
  fakturanummer text,
  belop numeric(12,2),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- Indeks
create index if not exists varelinjer_objekt_id_idx on varelinjer(objekt_id);

-- Row Level Security
alter table varelinjer enable row level security;

create policy "Innloggede brukere kan lese varelinjer"
  on varelinjer for select
  to authenticated
  using (true);

create policy "Innloggede brukere kan sette inn varelinjer"
  on varelinjer for insert
  to authenticated
  with check (true);

create policy "Innloggede brukere kan oppdatere varelinjer"
  on varelinjer for update
  to authenticated
  using (true);

create policy "Innloggede brukere kan slette varelinjer"
  on varelinjer for delete
  to authenticated
  using (true);
