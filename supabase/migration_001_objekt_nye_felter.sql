-- Kjør dette i Supabase SQL Editor
ALTER TABLE objekter ADD COLUMN IF NOT EXISTS bruker text;
ALTER TABLE objekter ADD COLUMN IF NOT EXISTS utlevert_dato date;
ALTER TABLE objekter ADD COLUMN IF NOT EXISTS leverandor text;
ALTER TABLE objekter ADD COLUMN IF NOT EXISTS fakturanummer text;
