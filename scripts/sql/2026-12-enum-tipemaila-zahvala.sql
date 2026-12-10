-- TipEmaila: dodaj vrijednost ZAHVALA (nedostaje u bazi, postoji u schema.prisma
-- od 622f838, 22.6.2026). Bez nje svaki EmailLog zapis mail zahvale (cron i ručno
-- iz admina) pada pri upisu — mail ode, ali se ne zabilježi, pa idempotencija
-- (EmailLog ZAHVALA POSLANO) ne radi.
-- Neovisno o deployu: može se pokrenuti ODMAH. Ne smije biti unutar BEGIN/COMMIT
-- na starijim Postgresima; ADD VALUE IF NOT EXISTS je idempotentan.

ALTER TYPE "TipEmaila" ADD VALUE IF NOT EXISTS 'ZAHVALA';

-- Provjera (mora sadržavati ZAHVALA):
-- SELECT e.enumlabel FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid
--  WHERE t.typname = 'TipEmaila' ORDER BY e.enumsortorder;
