-- ============================================================
-- Migration 003: Refaktorer objekter + ny varelinjer-struktur
-- Kjør dette i Supabase SQL Editor
-- ============================================================

-- Fjern utdaterte kolonner fra objekter
alter table objekter drop column if exists modell;
alter table objekter drop column if exists innkjopsdato;
alter table objekter drop column if exists leverandor;
alter table objekter drop column if exists fakturanummer;

-- Legg til nye kolonner på objekter
alter table objekter add column if not exists produktnavn text not null default '';
alter table objekter add column if not exists type text not null default 'leasing'; -- 'leasing' eller 'serviceavtale'
alter table objekter add column if not exists sist_justert date;

-- Drop og gjenopprett varelinjer med ny struktur
drop table if exists varelinjer;

create table varelinjer (
  id uuid primary key default gen_random_uuid(),
  objekt_id uuid not null references objekter(id) on delete cascade,
  beskrivelse text not null default '',
  pris numeric(12,2) not null default 0,
  antall numeric(10,3) not null default 1,
  dato date,
  referanse text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists varelinjer_objekt_id_idx on varelinjer(objekt_id);

alter table varelinjer enable row level security;

create policy "Innloggede brukere kan lese varelinjer"
  on varelinjer for select to authenticated using (true);

create policy "Innloggede brukere kan sette inn varelinjer"
  on varelinjer for insert to authenticated with check (true);

create policy "Innloggede brukere kan oppdatere varelinjer"
  on varelinjer for update to authenticated using (true);

create policy "Innloggede brukere kan slette varelinjer"
  on varelinjer for delete to authenticated using (true);
