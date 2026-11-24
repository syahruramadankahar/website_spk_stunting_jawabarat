# SPK Pemetaan Titik Buta Intervensi Stunting Jawa Tengah (AHP-TOPSIS)

Sistem Pendukung Keputusan (SPK) berbasis web untuk memetakan dan mengidentifikasi **titik buta (*blind spot*) intervensi stunting** di 35 Kabupaten/Kota Provinsi Jawa Tengah menggunakan metode hibrida **AHP (Analytic Hierarchy Process)** dan **TOPSIS (Technique for Order Preference by Similarity to Ideal Solution)**.

---

## 🏛️ Arsitektur Sistem

Sistem ini dirancang menggunakan arsitektur modular yang memisahkan komputasi analitik, penyajian antarmuka, dan persistensi data:

```
┌────────────────────────────────────────────────────────┐
│              Frontend: React (Vite) + Tailwind         │
│  - Deep Royal Blue (#1e40af) | Flat High-Contrast UI   │
│  - Direct Access (Tanpa Halaman Login)                 │
│  - 6 Modul Menu Navigasi Utama                         │
└───────────────────────────┬────────────────────────────┘
                            │ REST API (JSON)
┌───────────────────────────▼────────────────────────────┐
│              Backend: Python FastAPI                   │
│  - NumPy & Pandas (Komputasi Matriks AHP & TOPSIS)     │
│  - Export Engine (Excel .xlsx & PDF ReportLab)         │
│  - Validasi Skema Pydantic                             │
└───────────────────────────┬────────────────────────────┘
                            │ Client Library / SQL
┌───────────────────────────▼────────────────────────────┐
│              Database: Supabase (PostgreSQL)           │
│  - Kriteria (C1-C6) & Bobot Prioritas                  │
│  - Data 35 Kabupaten/Kota Jawa Tengah                  │
│  - Matriks Perbandingan Berpasangan & Hasil TOPSIS     │
└────────────────────────────────────────────────────────┘
```

### 1. Komponen & Tech Stack
- **Frontend**: **React (Vite)** + **Tailwind CSS**
  - Tema visual: *Deep Royal Blue* (`#1e40af`), antarmuka *flat high-contrast*, tanpa sistem login (akses langsung ke fitur analisis).
  - 6 Halaman Utama: Dashboard, Kelola Kriteria, Kelola Alternatif, Pembobotan AHP, Proses TOPSIS, dan Hasil Pemeringkatan.
- **Backend**: **Python FastAPI**
  - Mesin komputasi: **NumPy** & **Pandas** untuk normalisasi matriks, perhitungan bobot eigen vector, rasio konsistensi (CR), jarak Euclidean solusi ideal ($D^+ / D^-$), dan nilai preferensi ($V_i$).
  - Modul ekspor: **openpyxl** (Excel) dan **ReportLab** (Laporan PDF resmi).
- **Database**: **Supabase (PostgreSQL)**
  - Menyimpan data kriteria ($C_1 - C_6$), data 35 Kabupaten/Kota (alternatif $A_1 - A_{35}$), riwayat matriks perbandingan Saaty, serta hasil pemeringkatan.
- **Research & Validation**: **Jupyter Notebook**
  - Mengolah data mentah agregasi 2021-2024 (SSGI, SKI, STBM, BPS) dan memvalidasi keakuratan formulasi matematis AHP-TOPSIS sebelum diintegrasikan ke backend.

---

## 📂 Struktur Direktori Proyek

```text
SPK/
└── spk-stunting-jateng/
    ├── README.md                         # Dokumentasi arsitektur & panduan sistem
    ├── .gitignore                        # Konfigurasi ignore git
    ├── database/
    │   ├── 01_schema_supabase.sql        # Skema tabel kriteria, alternatif, matriks_ahp, hasil_topsis
    │   └── 02_seed_jateng_35.sql         # Data awal 6 kriteria & 35 Kab/Kota Jateng
    ├── notebooks/
    │   ├── data/                         # Tempat file Excel dataset mentah (SSGI/SKI/STBM)
    │   └── 01_validasi_ahp_topsis.ipynb  # Notebook validasi matematis untuk laporan riset
    ├── backend/
    │   ├── .env.example                  # Environment template Supabase URL & Key
    │   ├── requirements.txt              # Dependensi Python (fastapi, uvicorn, numpy, pandas, dll.)
    │   └── app/
    │       ├── __init__.py
    │       ├── main.py                   # Entry point FastAPI & konfigurasi CORS
    │       ├── core/
    │       │   ├── __init__.py
    │       │   └── config.py             # Konfigurasi environment & koneksi Supabase
    │       ├── models/
    │       │   ├── __init__.py
    │       │   └── schemas.py            # Pydantic schemas validasi I/O
    │       ├── services/
    │       │   ├── __init__.py
    │       │   ├── ahp_service.py        # Perhitungan Matriks Saaty, Eigen Vector, CI & CR
    │       │   ├── topsis_service.py     # Normalisasi R, Terbobot Y, A+/A-, D+/D-, Vi & Klasifikasi
    │       │   └── export_service.py     # Modul export Excel (.xlsx) & PDF
    │       └── routers/
    │           ├── __init__.py
    │           ├── kriteria.py           # Endpoint CRUD Kriteria (C1-C6)
    │           ├── alternatif.py         # Endpoint CRUD 35 Kab/Kota & Import Excel
    │           └── spk.py                # Endpoint kalkulasi AHP, TOPSIS, & pemeringkatan
    └── frontend/
        ├── .env.example                  # Environment template API Base URL
        ├── package.json                  # Konfigurasi Vite + React + Tailwind CSS
        ├── public/
        └── src/
            ├── main.jsx                  # Entry point React
            ├── App.jsx                   # Routing 6 menu navigasi utama
            ├── index.css                 # Styling Tailwind & variabel warna #1e40af
            ├── services/
            │   └── api.js                # Klien HTTP Axios/Fetch ke FastAPI
            ├── components/
            │   ├── layout/
            │   │   ├── Sidebar.jsx       # Navigasi 6 menu utama
            │   │   └── TopHeader.jsx     # Header bar seragam
            │   └── ui/
            │       ├── MetricCard.jsx    # Komponen kartu metrik statistik
            │       └── StatusBadge.jsx   # Komponen badge status (Kritis, Sedang, Terkendali)
            └── pages/
                ├── DashboardPage.jsx     # Ringkasan statistik & sebaran titik buta
                ├── KriteriaPage.jsx      # Manajemen 6 kriteria intervensi
                ├── AlternatifPage.jsx    # Manajemen 35 Kabupaten/Kota & import data
                ├── AhpPage.jsx           # Input matriks perbandingan & uji CR
                ├── TopsisPage.jsx        # Matriks keputusan terbobot & jarak ideal
                └── HasilPemeringkatanPage.jsx # Rangking akhir & unduh laporan
```

---

## 🚀 Panduan Menjalankan Sistem

### 1. Database (Supabase)
1. Buat project baru pada dashboard [Supabase](https://supabase.com).
2. Buka menu **SQL Editor**, lalu jalankan file skrip berurutan:
   - `database/01_schema_supabase.sql` (membuat tabel)
   - `database/02_seed_jateng_35.sql` (mengisi data kriteria C1-C6 dan 35 Kab/Kota)
3. Salin **Project URL** dan **Anon / Service Key** dari menu *Project Settings* > *API*.

### 2. Backend (FastAPI)
1. Masuk ke direktori backend:
   ```bash
   cd spk-stunting-jateng/backend
   ```
2. Buat dan aktifkan virtual environment:
   ```bash
   python -m venv venv
   # Windows:
   venv\Scripts\activate
   # Linux/macOS:
   source venv/bin/activate
   ```
3. Salin file `.env.example` menjadi `.env` lalu sesuaikan kredensial Supabase:
   ```bash
   cp .env.example .env
   ```
4. Pasang dependensi:
   ```bash
   pip install -r requirements.txt
   ```
5. Jalankan server FastAPI:
   ```bash
   uvicorn app.main:app --reload --port 8000
   ```
   Akses dokumentasi Swagger UI di: `http://localhost:8000/docs`.

### 3. Frontend (React + Vite)
1. Masuk ke direktori frontend:
   ```bash
   cd spk-stunting-jateng/frontend
   ```
2. Salin `.env.example` menjadi `.env`:
   ```bash
   cp .env.example .env
   ```
3. Pasang paket dependensi:
   ```bash
   npm install
   ```
4. Jalankan development server:
   ```bash
   npm run dev
   ```
   Akses aplikasi web di: `http://localhost:5173`.

### 4. Notebooks (Validasi Riset)
1. Pastikan kernel Jupyter terpasang dalam venv:
   ```bash
   pip install jupyter ipykernel
   ```
2. Buka notebook validasi:
   ```bash
   jupyter notebook notebooks/01_validasi_ahp_topsis.ipynb
   ```
