-- ============================================================
-- IT Teknikk AS – Leasing database schema
-- Kjør dette i Supabase SQL Editor
-- ============================================================

-- Kunder-tabell
create table if not exists kunder (
  id uuid primary key default gen_random_uuid(),
  firmanavn text not null,
  brukernavn text not null,
  leiesats numeric(5,2) not null default 8.00,
  sist_justert date,
  created_at timestamptz not null default now()
);

-- Objekter-tabell
create table if not exists objekter (
  id uuid primary key default gen_random_uuid(),
  kunde_id uuid not null references kunder(id) on delete cascade,
  objektnummer text not null,
  produkt_type text not null,
  modell text not null,
  innkjopsdato date not null,
  verdi numeric(12,2) not null,
  created_at timestamptz not null default now()
);

-- Indekser
create index if not exists objekter_kunde_id_idx on objekter(kunde_id);

-- Row Level Security (RLS)
alter table kunder enable row level security;
alter table objekter enable row level security;

-- Policy: kun innloggede admin-brukere kan lese og skrive
create policy "Innloggede brukere kan lese kunder"
  on kunder for select
  to authenticated
  using (true);

create policy "Innloggede brukere kan sette inn kunder"
  on kunder for insert
  to authenticated
  with check (true);

create policy "Innloggede brukere kan oppdatere kunder"
  on kunder for update
  to authenticated
  using (true);

create policy "Innloggede brukere kan slette kunder"
  on kunder for delete
  to authenticated
  using (true);

create policy "Innloggede brukere kan lese objekter"
  on objekter for select
  to authenticated
  using (true);

create policy "Innloggede brukere kan sette inn objekter"
  on objekter for insert
  to authenticated
  with check (true);

create policy "Innloggede brukere kan oppdatere objekter"
  on objekter for update
  to authenticated
  using (true);

create policy "Innloggede brukere kan slette objekter"
  on objekter for delete
  to authenticated
  using (true);

-- ============================================================
-- Eksempeldata (valgfritt – slett disse linjene i produksjon)
-- ============================================================
/*
insert into kunder (firmanavn, brukernavn, leiesats, sist_justert) values
  ('Christiania Entreprenør AS', 'Erland Kjærnet', 8.00, '2018-08-28');

insert into objekter (kunde_id, objektnummer, produkt_type, modell, innkjopsdato, verdi)
select id, '7007', 'PC', 'HP EliteBook 840 G9', '2018-08-21', 7779.95
from kunder where firmanavn = 'Christiania Entreprenør AS';
*/
