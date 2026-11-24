-- =============================================================================
-- FIX HAK AKSES PERMISSION SUPABASE UNTUK ANON & AUTHENTICATED
-- Jalankan skrip ini di SQL Editor dashboard Supabase jika muncul error:
-- "permission denied for table alternatif" (Error Code: 42501)
-- =============================================================================

-- 1. Berikan hak akses schema dan seluruh tabel di schema public
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;

-- 2. Pastikan tabel atau sequence baru di masa depan otomatis memiliki hak akses
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;

-- 3. Pastikan RLS mengizinkan select, insert, update, delete untuk public
ALTER TABLE kriteria ENABLE ROW LEVEL SECURITY;
ALTER TABLE alternatif ENABLE ROW LEVEL SECURITY;
ALTER TABLE matriks_ahp ENABLE ROW LEVEL SECURITY;
ALTER TABLE hasil_topsis ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read on kriteria" ON kriteria;
DROP POLICY IF EXISTS "Allow public write on kriteria" ON kriteria;
CREATE POLICY "Allow public read on kriteria" ON kriteria FOR SELECT USING (true);
CREATE POLICY "Allow public write on kriteria" ON kriteria FOR ALL USING (true);

DROP POLICY IF EXISTS "Allow public read on alternatif" ON alternatif;
DROP POLICY IF EXISTS "Allow public write on alternatif" ON alternatif;
CREATE POLICY "Allow public read on alternatif" ON alternatif FOR SELECT USING (true);
CREATE POLICY "Allow public write on alternatif" ON alternatif FOR ALL USING (true);

DROP POLICY IF EXISTS "Allow public read on matriks_ahp" ON matriks_ahp;
DROP POLICY IF EXISTS "Allow public write on matriks_ahp" ON matriks_ahp;
CREATE POLICY "Allow public read on matriks_ahp" ON matriks_ahp FOR SELECT USING (true);
CREATE POLICY "Allow public write on matriks_ahp" ON matriks_ahp FOR ALL USING (true);

DROP POLICY IF EXISTS "Allow public read on hasil_topsis" ON hasil_topsis;
DROP POLICY IF EXISTS "Allow public write on hasil_topsis" ON hasil_topsis;
CREATE POLICY "Allow public read on hasil_topsis" ON hasil_topsis FOR SELECT USING (true);
CREATE POLICY "Allow public write on hasil_topsis" ON hasil_topsis FOR ALL USING (true);
