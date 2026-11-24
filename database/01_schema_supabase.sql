-- =============================================================================
-- Skema Database Supabase PostgreSQL
-- Sistem Pendukung Keputusan Pemetaan Titik Buta Intervensi Stunting Jawa Tengah
-- Metode: Analytic Hierarchy Process (AHP) & TOPSIS
-- =============================================================================

-- Ekstensi UUID (opsional jika dibutuhkan)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Hapus tabel jika sudah ada sebelumnya
DROP TABLE IF EXISTS hasil_topsis CASCADE;
DROP TABLE IF EXISTS matriks_ahp CASCADE;
DROP TABLE IF EXISTS alternatif CASCADE;
DROP TABLE IF EXISTS kriteria CASCADE;

-- 1. TABEL KRITERIA (C1 - C6)
CREATE TABLE kriteria (
    id SERIAL PRIMARY KEY,
    kode VARCHAR(10) NOT NULL UNIQUE,
    nama VARCHAR(255) NOT NULL,
    satuan VARCHAR(50) DEFAULT '%',
    atribut VARCHAR(10) NOT NULL CHECK (atribut IN ('benefit', 'cost')),
    bobot_ahp NUMERIC(8, 6) DEFAULT 0.000000,
    urutan INT NOT NULL,
    deskripsi TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. TABEL ALTERNATIF (35 KABUPATEN/KOTA JAWA TENGAH)
CREATE TABLE alternatif (
    id SERIAL PRIMARY KEY,
    kode VARCHAR(10) NOT NULL UNIQUE,
    wilayah VARCHAR(255) NOT NULL UNIQUE,
    c1 NUMERIC(10, 4) NOT NULL, -- Prevalensi Stunting (%) [Benefit]
    c2 NUMERIC(10, 4) NOT NULL, -- ASI Eksklusif (%) [Cost]
    c3 NUMERIC(10, 4) NOT NULL, -- Imunisasi Dasar Lengkap (%) [Cost]
    c4 NUMERIC(10, 4) NOT NULL, -- TTD Ibu Hamil (%) [Cost]
    c5 NUMERIC(10, 4) NOT NULL, -- Akses Sanitasi Layak (%) [Cost]
    c6 NUMERIC(10, 4) NOT NULL, -- Akses Air Minum Layak (%) [Cost]
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. TABEL MATRIKS PERBANDINGAN BERPASANGAN AHP
CREATE TABLE matriks_ahp (
    id SERIAL PRIMARY KEY,
    kriteria_row VARCHAR(10) NOT NULL REFERENCES kriteria(kode) ON DELETE CASCADE,
    kriteria_col VARCHAR(10) NOT NULL REFERENCES kriteria(kode) ON DELETE CASCADE,
    nilai NUMERIC(10, 4) NOT NULL,
    is_default BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT uq_ahp_row_col UNIQUE (kriteria_row, kriteria_col)
);

-- 4. TABEL HASIL PERANGKINGAN TOPSIS
CREATE TABLE hasil_topsis (
    id SERIAL PRIMARY KEY,
    alternatif_id INT REFERENCES alternatif(id) ON DELETE CASCADE,
    wilayah VARCHAR(255) NOT NULL,
    d_pos NUMERIC(12, 6) NOT NULL,
    d_neg NUMERIC(12, 6) NOT NULL,
    vi NUMERIC(12, 6) NOT NULL,
    kategori VARCHAR(100) NOT NULL,
    ranking INT NOT NULL,
    computed_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexing untuk optimasi query
CREATE INDEX idx_alternatif_wilayah ON alternatif(wilayah);
CREATE INDEX idx_hasil_topsis_ranking ON hasil_topsis(ranking);
CREATE INDEX idx_kriteria_kode ON kriteria(kode);

-- Function & Trigger untuk updated_at otomatis
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_kriteria_updated_at
BEFORE UPDATE ON kriteria
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_alternatif_updated_at
BEFORE UPDATE ON alternatif
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_matriks_ahp_updated_at
BEFORE UPDATE ON matriks_ahp
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =============================================================================
-- HAK AKSES ROLE & ROW LEVEL SECURITY (RLS)
-- Memberikan izin SELECT, INSERT, UPDATE, DELETE ke role anon dan authenticated
-- agar API publishable key / anon key dapat membaca & menulis data dengan lancar.
-- =============================================================================
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;

ALTER TABLE kriteria ENABLE ROW LEVEL SECURITY;
ALTER TABLE alternatif ENABLE ROW LEVEL SECURITY;
ALTER TABLE matriks_ahp ENABLE ROW LEVEL SECURITY;
ALTER TABLE hasil_topsis ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read on kriteria" ON kriteria FOR SELECT USING (true);
CREATE POLICY "Allow public write on kriteria" ON kriteria FOR ALL USING (true);

CREATE POLICY "Allow public read on alternatif" ON alternatif FOR SELECT USING (true);
CREATE POLICY "Allow public write on alternatif" ON alternatif FOR ALL USING (true);

CREATE POLICY "Allow public read on matriks_ahp" ON matriks_ahp FOR SELECT USING (true);
CREATE POLICY "Allow public write on matriks_ahp" ON matriks_ahp FOR ALL USING (true);

CREATE POLICY "Allow public read on hasil_topsis" ON hasil_topsis FOR SELECT USING (true);
CREATE POLICY "Allow public write on hasil_topsis" ON hasil_topsis FOR ALL USING (true);
