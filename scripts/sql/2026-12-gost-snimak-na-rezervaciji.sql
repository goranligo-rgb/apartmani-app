-- Zadatak B: isti email = prepisana imena.
-- Izvršava se RUČNO u Supabase SQL Editoru (prisma migrate je zabranjen).
--
-- KORAK 1 — SADA (bezopasno: samo nove prazne kolone; postojeći kod ih ignorira)
BEGIN;
ALTER TABLE "Rezervacija"
  ADD COLUMN IF NOT EXISTS "gostIme"     TEXT,
  ADD COLUMN IF NOT EXISTS "gostPrezime" TEXT,
  ADD COLUMN IF NOT EXISTS "gostTelefon" TEXT;
COMMIT;

-- Provjera koraka 1 (treba vratiti 3 retka):
-- SELECT column_name, data_type FROM information_schema.columns
--  WHERE table_name = 'Rezervacija' AND column_name IN ('gostIme','gostPrezime','gostTelefon');


-- KORAK 2 — TEK ODMAH NAKON DEPLOYA novog koda (ne prije!)
-- Sadašnji (stari) kod radi prisma upsert po emailu = INSERT ... ON CONFLICT ("email"),
-- koji bez unique indeksa PADA → web rezervacije s postojećim emailom ne bi prolazile.
-- Novi kod ne ovisi o unique indeksu.
BEGIN;
DROP INDEX IF EXISTS "Gost_email_key";
CREATE INDEX IF NOT EXISTS "Gost_email_idx" ON "Gost" ("email");
COMMIT;

-- Provjera koraka 2 (Gost_email_key nestao, Gost_email_idx postoji):
-- SELECT indexname, indexdef FROM pg_indexes WHERE tablename = 'Gost';
