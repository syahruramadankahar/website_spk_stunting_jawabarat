# SPK Titik Buta Intervensi Stunting Provinsi Jawa Tengah (Versi 2.4)

[![React](https://img.shields.io/badge/React-18.3.1-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6.0.1-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![Vercel](https://img.shields.io/badge/Vercel-Deployed-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://spk-stunting-jateng.vercel.app/)
[![License](https://img.shields.io/badge/License-Academic%20%2F%20MIT-1E40AF?style=for-the-badge)](#tim-pengembang--kontak)

Sistem Pendukung Keputusan (SPK) berbasis web untuk memetakan dan mengidentifikasi wilayah **"titik buta" (*blind spot*) intervensi stunting** di **35 Kabupaten/Kota Provinsi Jawa Tengah** menggunakan metode hibrida **AHP (*Analytic Hierarchy Process*)** dan **TOPSIS (*Technique for Order Preference by Similarity to Ideal Solution*)**.

Wilayah titik buta didefinisikan sebagai daerah dengan beban prevalensi stunting tinggi, namun cakupan layanan intervensi kesehatan spesifik dan sensitif (ASI eksklusif, imunisasi, tablet tambah darah ibu hamil, sanitasi layak, dan air minum layak) masih rendah sehingga membutuhkan prioritas penanganan segera.

> **Demo Live:** [https://spk-stunting-jateng.vercel.app/](https://spk-stunting-jateng.vercel.app/) *(dapat diakses langsung tanpa login)*

---

## Daftar Isi

- [Fitur Utama](#fitur-utama)
- [Metodologi & Kriteria Penilaian](#metodologi--kriteria-penilaian)
- [Dataset & Sumber Data Resmi](#dataset--sumber-data-resmi)
- [Arsitektur & Tech Stack](#arsitektur--tech-stack)
- [Struktur Direktori Proyek](#struktur-direktori-proyek)
- [Panduan Instalasi & Menjalankan Secara Lokal](#panduan-instalasi--menjalankan-secara-lokal)
- [Ringkasan Endpoint API Utama](#ringkasan-endpoint-api-utama)
- [Panduan Penggunaan Singkat (Alur 4 Langkah)](#panduan-penggunaan-singkat-alur-4-langkah)
- [Klaim, Batasan Sistem, & Disclaimer](#klaim-batasan-sistem--disclaimer)
- [Tim Pengembang & Kontak](#tim-pengembang--kontak)

---

## Fitur Utama

- **Akses Langsung & Alur 4 Langkah Terpandu:** Antarmuka responsif (*Deep Royal Blue* `#1E40AF`, *flat high-contrast*) tanpa halaman login yang memandu pengguna dari **Kelola Kriteria → Kelola Alternatif → Pembobotan AHP → Proses TOPSIS & Pemeringkatan**.
- **Penguncian 6 Kriteria Standar (`C1`–`C6`) & Simulasi Atribut:** Struktur 6 indikator standar dikunci di UI dan API (`403 Forbidden` untuk tambah/hapus kriteria) demi menjaga integritas matriks AHP $6 \times 6$, namun mendukung perubahan tipe atribut (**Benefit** / **Cost**) untuk simulasi arah prioritas serta tombol reset default.
- **Manajemen 35 Wilayah, Import/Template Excel, & Auto-Geocoding:** CRUD lengkap untuk data Kabupaten/Kota, unduh template `.xlsx` resmi (2 *sheet*), import file Excel *single-sheet* maupun *multi-sheet* tahunan (agregasi rata-rata otomatis), serta tombol **Cari Koordinat Otomatis** berbasis **Nominatim OpenStreetMap**.
- **Matriks Perbandingan Saaty & Proteksi $CR \le 0{,}10$:** Input matriks perbandingan berpasangan skala Saaty (`1–9` dan kebalikan `1/2`–`1/9`) dengan diagonal terkunci `1.00`, pengisian resiprokal segitiga bawah otomatis ($1/a_{ij}$), dan penguncian tombol lanjut ke TOPSIS apabila nilai *Consistency Ratio* ($CR$) melebihi `0,10`.
- **Transparansi 5 Tab Komputasi TOPSIS:** Menampilkan seluruh tahapan matematis secara rinci: (1) Matriks Keputusan ($X$), (2) Normalisasi Euclidean ($R$), (3) Matriks Ternormalisasi Terbobot ($Y/V$), (4) Solusi Ideal Positif & Negatif ($A^+$ & $A^-$), serta (5) Jarak Euclidean ($D^+$, $D^-$) dan Nilai Preferensi ($V_i$).
- **Peta Interaktif Leaflet & Auto-Fit Lintas Wilayah:** Visualisasi spasial berbasis **Leaflet** dan tile **Esri World Light Gray Canvas**, filter status interaktif (`Semua`, `Kritis`, `Sedang`, `Terkendali`), kamus koordinat fallback 35 Kab/Kota Jawa Tengah, serta *auto-fit bounds* adaptif untuk koordinat di dalam maupun luar Jawa Tengah.
- **Modal Detail Komparasi vs Rerata Provinsi:** Mengaudit setiap indikator wilayah (`C1`–`C6`) secara visual terhadap rata-rata Provinsi Jawa Tengah, menandai indikator defisit (*blind spot*), dan menyajikan rekomendasi kebijakan spesifik lokus.
- **Ekspor Laporan Excel & PDF Resmi:** Mengunduh laporan pemeringkatan lengkap berformat **Microsoft Excel (`.xlsx`)** dengan pewarnaan kategori serta **PDF Landscape A4** siap cetak melalui *ReportLab*.

---

## Metodologi & Kriteria Penilaian

Sistem menggabungkan **AHP** untuk menghasilkan bobot prioritas yang teruji konsistensinya secara matematis, kemudian meneruskannya ke **TOPSIS** untuk mengukur kedekatan relatif setiap wilayah terhadap kondisi paling darurat (*Solusi Ideal Positif* $A^+$).

### 1. Enam Kriteria Standar Terkunci (`C1`–`C6`)

Pada pemetaan titik buta stunting, kriteria beban masalah bertipe **Benefit** (nilai tinggi = urgensi tinggi), sedangkan kriteria cakupan layanan intervensi bertipe **Cost** (capaian rendah = defisit intervensi / titik buta kritis):

| Kode | Nama Kriteria | Satuan | Tipe Atribut | Interpretasi dalam SPK | Bobot AHP Default ($W_j$) | Persentase |
| :--- | :--- | :---: | :---: | :--- | :---: | :---: |
| **`C1`** | Prevalensi Stunting | `%` | **Benefit** | Makin tinggi prevalensi balita stunting ($TB/U < -2\text{ SD}$), makin mendesak intervensi. | `0.355064` | `35,51%` |
| **`C2`** | ASI Eksklusif | `%` | **Cost** | Makin rendah cakupan bayi 0–5 bulan mendapat ASI eksklusif, makin kritis titik butanya. | `0.219744` | `21,97%` |
| **`C3`** | Imunisasi Dasar Lengkap | `%` | **Cost** | Makin rendah capaian imunisasi anak 12–23 bulan, makin tinggi kerentanan infeksi. | `0.121865` | `12,19%` |
| **`C4`** | TTD Ibu Hamil | `%` | **Cost** | Makin rendah konsumsi minimal 90 Tablet Tambah Darah, makin tinggi risiko anemia/BBLR. | `0.107976` | `10,80%` |
| **`C5`** | Akses Sanitasi Layak | `%` | **Cost** | Makin rendah akses jamban sehat/sanitasi layak, makin tinggi risiko infeksi kronis. | `0.107976` | `10,80%` |
| **`C6`** | Akses Air Minum Layak | `%` | **Cost** | Makin rendah akses sumber air minum terlindung, makin tinggi kerentanan lingkungan. | `0.087375` | `8,74%` |

> **Validasi Konsistensi Matriks AHP Default ($6 \times 6$):**  
> $\lambda_{\max} = 6{,}0594$ • $CI = 0{,}0119$ • $RI = 1{,}24$ ($n = 6$) • $CR = 0{,}0096 \le 0{,}10$ **(Konsisten)**

### 2. Formulasi Matematis Singkat

1. **Konversi Skala & Normalisasi Euclidean ($R$):**  
   Nilai persentase pada matriks keputusan dibagi `100` ($X_{ij}$), lalu dinormalisasi:
   $$R_{ij} = \frac{X_{ij}}{\sqrt{\sum_{i=1}^{m} X_{ij}^2}}$$
2. **Matriks Terbobot ($V$):** $V_{ij} = R_{ij} \times W_j$
3. **Solusi Ideal Positif ($A^+$) & Negatif ($A^-$):**
   - Untuk atribut **Benefit**: $A_j^+ = \max_i V_{ij}$ dan $A_j^- = \min_i V_{ij}$
   - Untuk atribut **Cost**: $A_j^+ = \min_i V_{ij}$ dan $A_j^- = \max_i V_{ij}$
4. **Jarak Euclidean & Nilai Preferensi ($V_i$):**
   $$D_i^+ = \sqrt{\sum_{j=1}^{n} (V_{ij} - A_j^+)^2}, \qquad D_i^- = \sqrt{\sum_{j=1}^{n} (V_{ij} - A_j^-)^2}, \qquad V_i = \frac{D_i^-}{D_i^+ + D_i^-}$$

### 3. Ambang Batas (*Threshold*) Klasifikasi Skor Preferensi ($V_i$)

| Kategori Klasifikasi | Rentang Nilai Preferensi ($V_i$) | Indikator Warna | Distribusi Baseline (2021–2024) |
| :--- | :---: | :---: | :--- |
| **Kritis (Prioritas Utama)** | $V_i \ge 0{,}667$ | Merah (`#DC2626`) | **3 Kab/Kota:** Kab. Brebes (`0,707334`), Kab. Temanggung (`0,695096`), Kab. Wonosobo (`0,671674`) |
| **Sedang (Dipertimbangkan)** | $0{,}333 \le V_i < 0{,}667$ | Kuning/Amber (`#D97706`) | **27 Kab/Kota** |
| **Terkendali (Tidak Layak Intervensi Utama)** | $V_i < 0{,}333$ | Hijau (`#059669`) | **5 Kab/Kota:** Kab. Purworejo (`0,274012`), Kab. Cilacap (`0,241202`), Kab. Demak (`0,219706`), Kota Surakarta (`0,210559`), Kota Semarang (`0,125665`) |

---

## Dataset & Sumber Data Resmi

- **Cakupan & Periode Baseline:** Data agregasi rata-rata 4 tahun (**2021–2024**) untuk **35 Kabupaten/Kota** di Provinsi Jawa Tengah (terdiri dari 29 Kabupaten dan 6 Kota Madya, berkode `A01`–`A35`).
- **Sumber Data Sekunder Resmi:**
  - **SSGI** (Survei Status Gizi Indonesia)
  - **SKI** (Survei Kesehatan Indonesia)
  - **Profil Kesehatan Dinas Kesehatan Provinsi Jawa Tengah**
  - **BPS Provinsi Jawa Tengah** (Badan Pusat Statistik)
- **Format File Excel yang Didukung (*Import Excel*):**
  - Mendukung ekstensi `.xlsx` dan `.xls`.
  - **Single-sheet maupun Multi-sheet Tahunan:** Dapat berupa satu sheet (`Data_Alternatif`) maupun beberapa sheet tahunan (misalnya `2021`, `2022`, `2023`, `2024`), di mana sistem otomatis menghitung rata-rata per wilayah. Sheet bertema petunjuk (`panduan`, `petunjuk`, `guide`, `baca`, `instruksi`, `readme`, `info`) diabaikan secara otomatis.
  - **Penamaan Kolom Fleksibel:** Mendukung header template resmi (contoh: `Prevalensi Stunting (%)\n(Benefit)`) maupun format ringkas (`Wilayah`, `C1`, `C2`, `C3`, `C4`, `C5`, `C6`).
  - **Format Angka Numerik:** Nilai indikator dimasukkan sebagai angka desimal **tanpa simbol `%`** (contoh: `25.03` atau `25,03`; sistem mendukung pemisah desimal titik maupun koma).
  - **Koordinat Peta Opsional:** Mendukung kolom opsional `Latitude (Opsional)` (`-90` s.d. `90`) dan `Longitude (Opsional)` (`-180` s.d. `180`). Jika dikosongkan untuk wilayah Jawa Tengah, peta akan memanfaatkan kamus koordinat fallback 35 Kabupaten/Kota.

---

## Arsitektur & Tech Stack

Sistem memisahkan lapisan antarmuka SPA (*Single Page Application*), layanan komputasi REST API stateless, dan persistensi basis data relasional:

```text
┌──────────────────────────────────────────────────────────────────────┐
│                   Frontend: React 18 (Vite) + Tailwind               │
│  • 6 Halaman Modul + Peta Leaflet (Esri Light Gray Canvas)           │
│  • Auto-Geocoding via Nominatim OpenStreetMap API                    │
└──────────────────────────────────┬───────────────────────────────────┘
                                   │ HTTPS / REST JSON (Axios)
┌──────────────────────────────────▼───────────────────────────────────┐
│                 Backend: Python FastAPI (Vercel ASGI)                │
│  • Pure-Python Engine (ahp_service.py & topsis_service.py)           │
│  • Excel Import/Template (openpyxl) & Export PDF (ReportLab)         │
│  • Validasi Skema Pydantic v2 & In-Memory Fallback                   │
└──────────────────────────────────┬───────────────────────────────────┘
                                   │ supabase-py Client
┌──────────────────────────────────▼───────────────────────────────────┐
│                    Database: Supabase (PostgreSQL)                   │
│  • Tabel: kriteria, alternatif, matriks_ahp, hasil_topsis            │
└──────────────────────────────────────────────────────────────────────┘
```

### Rincian Dependensi & Layanan

| Lapisan | Teknologi / Paket | Versi | Peran Utama |
| :--- | :--- | :---: | :--- |
| **Frontend** | `react`, `react-dom` | `^18.3.1` | Pustaka antarmuka pengguna berbasis komponen |
| | `vite`, `@vitejs/plugin-react` | `^6.0.1` / `^4.3.4` | Bundler dan development server |
| | `tailwindcss`, `postcss`, `autoprefixer` | `^3.4.15` / `^8.4.49` / `^10.4.20` | Utilitas styling & desain *flat high-contrast* |
| | `leaflet`, `react-leaflet` | `^1.9.4` / `^4.2.1` | Peta interaktif sebaran titik buta wilayah |
| | `axios` | `^1.7.9` | Klien HTTP untuk konsumsi REST API FastAPI |
| | `lucide-react` | `^0.460.0` | Ikon antarmuka |
| **Backend** | Pure-Python (`math`, `typing`, `datetime`) | Python 3.x | Komputasi matriks AHP & TOPSIS tanpa overhead NumPy/Pandas |
| | `fastapi`, `uvicorn` | `>=0.115.0` / `>=0.32.0` | Framework REST API dan server ASGI |
| | `pydantic` | `>=2.10.0` | Validasi skema request/response JSON |
| | `openpyxl` | `>=3.1.5` | Generator template, import `.xlsx`, dan export laporan Excel |
| | `reportlab` | `>=4.2.5` | Generator laporan resmi cetak PDF (*Landscape A4*) |
| | `supabase`, `httpx` | `>=2.10.0` / `>=0.27.0` | Integrasi klien PostgreSQL Supabase & transport HTTP |
| | `python-dotenv`, `python-multipart` | `>=1.0.1` / `>=0.0.12` | Pembacaan file `.env` dan upload file `multipart/form-data` |
| **Database & Hosting** | Supabase (PostgreSQL) | Cloud | Persistensi tabel `kriteria`, `alternatif`, `matriks_ahp`, `hasil_topsis` |
| | Vercel | Serverless + Static | Hosting SPA frontend & Python ASGI entrypoint (`api/index.py`) |
| **Layanan Eksternal** | Esri World Light Gray Canvas | Tile REST | Basemap & label peta Leaflet (`Base` + `Reference` layers) |
| | Nominatim OpenStreetMap | Public API | Pencarian koordinat *latitude/longitude* wilayah otomatis |

---

## Struktur Direktori Proyek

```text
spk-stunting-jateng/
├── .gitignore
├── README.md
├── requirements.txt                           # Dependensi Python root untuk runtime Vercel
├── api/
│   ├── index.py                               # Entrypoint ASGI FastAPI untuk Vercel Serverless
│   └── requirements.txt                       # Dependensi Python untuk fungsi serverless /api
├── backend/
│   ├── .env.example                           # Template environment backend (SUPABASE_URL, SUPABASE_KEY)
│   ├── requirements.txt                       # Dependensi Python backend lokal
│   └── app/
│       ├── __init__.py
│       ├── main.py                            # Inisialisasi FastAPI, CORS, health check & registrasi router
│       ├── core/
│       │   ├── __init__.py
│       │   ├── config.py                      # Loader .env & manajemen koneksi klien Supabase
│       │   └── state.py                       # Repository stateless Supabase & in-memory fallback
│       ├── models/
│       │   ├── __init__.py
│       │   └── schemas.py                     # Skema Pydantic (Kriteria, Alternatif, AHP, TOPSIS)
│       ├── routers/
│       │   ├── __init__.py
│       │   ├── kriteria.py                    # Endpoint CRUD/Reset Kriteria (C1-C6 terkunci)
│       │   ├── alternatif.py                  # Endpoint CRUD Wilayah, Template & Import Excel
│       │   └── spk.py                         # Endpoint AHP, TOPSIS, Export Excel & Export PDF
│       └── services/
│           ├── __init__.py
│           ├── ahp_service.py                 # Perhitungan Matriks Saaty, Eigen Vector, CI & CR
│           ├── topsis_service.py              # Normalisasi R, Terbobot V, A+/A-, D+/D-, Vi & Klasifikasi
│           └── export_service.py              # Pembuat file Excel (.xlsx), Template Import & PDF (ReportLab)
├── database/
│   ├── 01_schema_supabase.sql                 # Skema tabel kriteria, alternatif, matriks_ahp, hasil_topsis & RLS
│   ├── 02_seed_jateng_35.sql                  # Seed 6 kriteria, 35 Kab/Kota Jateng, matriks AHP & hasil awal
│   └── 03_fix_permissions.sql                 # Perbaikan GRANT & policy RLS jika terjadi error 42501
├── docs/
│   └── design/                                # Referensi mockup antarmuka aplikasi (.png)
├── frontend/
│   ├── .env.example                           # Template environment frontend (VITE_API_BASE_URL)
│   ├── index.html                             # Entry HTML & Google Fonts (Plus Jakarta Sans, JetBrains Mono)
│   ├── package.json                           # Manifest paket npm & skrip Vite
│   ├── postcss.config.js                      # Konfigurasi PostCSS
│   ├── tailwind.config.js                     # Konfigurasi palet brand & font Tailwind CSS
│   ├── vercel.json                            # Aturan rewrite SPA untuk deployment frontend Vercel
│   ├── vite.config.js                         # Konfigurasi dev server Vite (port 5173)
│   ├── public/
│   └── src/
│       ├── main.jsx                           # Bootstrap React root
│       ├── App.jsx                            # State navigasi 6 halaman utama & layout shell
│       ├── index.css                          # Styling global Tailwind & kustomisasi popup Leaflet
│       ├── services/
│       │   └── api.js                         # Klien Axios & deteksi dinamis API Base URL
│       ├── components/
│       │   ├── layout/
│       │   │   ├── Sidebar.jsx                # Navigasi persistent desktop & mobile drawer
│       │   │   └── TopHeader.jsx              # Header bar aplikasi & indikator periode data
│       │   └── ui/
│       │       ├── BrandLogo.jsx              # Komponen logo SVG aplikasi
│       │       ├── ConfirmModal.jsx           # Modal konfirmasi aksi hapus/reset
│       │       ├── JatengMap.jsx              # Peta interaktif Leaflet + Esri + Auto-Fit + Filter status
│       │       ├── LoadingOverlay.jsx         # Overlay pemrosesan asinkron
│       │       ├── MetricCard.jsx             # Kartu metrik statistik
│       │       ├── Skeleton.jsx               # Komponen loading skeleton kartu & tabel
│       │       ├── StatusBadge.jsx            # Badge status (Kritis, Sedang, Terkendali)
│       │       ├── ToastProvider.jsx          # Notifikasi toast umpan balik pengguna
│       │       ├── Tooltip.jsx                # Tooltip glosarium istilah SPK
│       │       └── WilayahDetailModal.jsx     # Modal komparasi indikator wilayah vs rerata Jateng
│       └── pages/
│           ├── DashboardPage.jsx              # Ringkasan KPI, alur 4 langkah, disclaimer, peta & Top 5
│           ├── KriteriaPage.jsx               # Daftar 6 kriteria terkunci & ubah atribut Benefit/Cost
│           ├── AlternatifPage.jsx             # Tabel 35 wilayah, CRUD, geocode & import/template Excel
│           ├── AhpPage.jsx                    # Matriks perbandingan Saaty, bobot Wj & validasi CR <= 0.10
│           ├── TopsisPage.jsx                 # Transparansi 5 tab perhitungan TOPSIS
│           └── HasilPemeringkatanPage.jsx     # Peringkat lengkap, peta sebaran, detail modal & ekspor
└── notebooks/
    ├── 01_validasi_ahp_topsis.ipynb           # Notebook validasi matematis AHP-TOPSIS
    └── data/
        ├── AHP_TOPSIS.ipynb                   # Eksplorasi perhitungan dataset
        └── Dataset_Stunting.xlsx              # Dataset mentah agregasi 2021-2024
```

---

## Panduan Instalasi & Menjalankan Secara Lokal

### Prasyarat

- **Node.js** (disarankan v18 atau lebih baru) dan **npm**
- **Python 3.10+** beserta **pip**
- **Akun Supabase** (opsional untuk uji coba cepat karena backend memiliki *in-memory fallback* otomatis, namun wajib untuk persistensi data permanen)

### 1. Clone Repositori

```bash
git clone <URL_REPOSITORI_ANDA> spk-stunting-jateng
cd spk-stunting-jateng
```

### 2. Konfigurasi Database Supabase

1. Buat proyek baru pada [Supabase Dashboard](https://supabase.com/).
2. Buka menu **SQL Editor**, lalu jalankan skrip berikut secara berurutan:
   - `database/01_schema_supabase.sql` — membuat tabel `kriteria`, `alternatif`, `matriks_ahp`, `hasil_topsis`, trigger `updated_at`, serta hak akses RLS.
   - `database/02_seed_jateng_35.sql` — mengisi data awal 6 kriteria standar, 35 Kabupaten/Kota Jawa Tengah (2021–2024), matriks AHP default, dan hasil TOPSIS baseline.
   - *(Opsional)* `database/03_fix_permissions.sql` — jalankan hanya jika muncul galat hak akses `permission denied for table alternatif` (kode error `42501`).
3. Catat **Project URL** dan **API Key** (*anon/publishable key*) melalui menu **Project Settings → API**.

> **Catatan Mode Fallback:** Jika kredensial Supabase tidak diisi, server FastAPI tetap berjalan menggunakan data baseline di memori (*In-Memory Fallback*), namun perubahan tidak tersimpan setelah server dimulai ulang.

### 3. Konfigurasi & Jalankan Backend (FastAPI)

Buka terminal pertama dan masuk ke direktori `backend/`:

```bash
cd backend
```

Buat dan aktifkan *virtual environment*:

- **Windows (PowerShell):**
  ```powershell
  python -m venv .venv
  .\.venv\Scripts\Activate.ps1
  Copy-Item .env.example .env
  ```
- **Linux / macOS:**
  ```bash
  python3 -m venv .venv
  source .venv/bin/activate
  cp .env.example .env
  ```

Sesuaikan isi `backend/.env` dengan kredensial Supabase Anda:

```env
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_KEY=<supabase-anon-atau-publishable-key>
```

Pasang dependensi Python dan jalankan server pengembangan FastAPI:

```bash
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

- API berjalan di: `http://localhost:8000`
- Dokumentasi Swagger UI: `http://localhost:8000/docs`
- Pemeriksaan status server & DB: `http://localhost:8000/api/health`

### 4. Konfigurasi & Jalankan Frontend (React + Vite)

Buka terminal kedua dari root proyek lalu masuk ke direktori `frontend/`:

```bash
cd frontend
```

Salin file template environment:

- **Windows (PowerShell):**
  ```powershell
  Copy-Item .env.example .env
  ```
- **Linux / macOS:**
  ```bash
  cp .env.example .env
  ```

Pastikan `frontend/.env` mengarah ke server backend lokal (sesuai `frontend/.env.example`):

```env
VITE_API_BASE_URL=http://localhost:8000
```

Pasang paket npm dan jalankan Vite dev server:

```bash
npm install
npm run dev
```

Akses aplikasi web secara lokal melalui browser di `http://localhost:5173`.

---

## Ringkasan Endpoint API Utama

Seluruh endpoint utama (kecuali `/` dan `/api/health`) menggunakan prefix `/api`.

### Sistem & Kesehatan Layanan

| Metode | Endpoint | Deskripsi |
| :---: | :--- | :--- |
| `GET` | `/` | Informasi status layanan, daftar rute API, dan mode database aktif |
| `GET` | `/api/health` | Pemeriksaan kesehatan server & koneksi Supabase (`SUPABASE_CONNECTED` / `IN_MEMORY_FALLBACK`) |

### Kriteria (`backend/app/routers/kriteria.py`)

| Metode | Endpoint | Deskripsi |
| :---: | :--- | :--- |
| `GET` | `/api/kriteria` | Mengambil seluruh daftar kriteria aktif (`C1`–`C6`) terurut berdasarkan `urutan` |
| `GET` | `/api/kriteria/{kode}` | Mengambil detail kriteria berdasarkan kode (contoh: `C1`) |
| `PUT` | `/api/kriteria/{kode}` | Mengubah tipe atribut (`benefit` atau `cost`) dan memicu perhitungan ulang TOPSIS |
| `POST` | `/api/kriteria/reset-default` | Mengembalikan 6 kriteria & matriks AHP ke pengaturan default |
| `POST` | `/api/kriteria` | *Dinonaktifkan (`403 Forbidden`)* — struktur 6 kriteria standar dikunci |
| `DELETE` | `/api/kriteria/{kode}` | *Dinonaktifkan (`403 Forbidden`)* — struktur 6 kriteria standar dikunci |

### Alternatif & Excel (`backend/app/routers/alternatif.py`)

| Metode | Endpoint | Deskripsi |
| :---: | :--- | :--- |
| `GET` | `/api/alternatif` | Mengambil seluruh data alternatif wilayah (35 Kab/Kota) |
| `GET` | `/api/alternatif/{kode}` | Mengambil detail satu wilayah berdasarkan kode (contoh: `A01`) |
| `POST` | `/api/alternatif` | Menambah entitas wilayah baru (termasuk koordinat opsional) & memperbarui TOPSIS |
| `PUT` | `/api/alternatif/{kode}` | Memperbarui nilai indikator `c1`–`c6`, nama wilayah, atau koordinat & memperbarui TOPSIS |
| `DELETE` | `/api/alternatif/{kode}` | Menghapus entitas wilayah & menghitung ulang TOPSIS |
| `POST` | `/api/alternatif/reset-default` | Mengembalikan seluruh alternatif ke 35 Kab/Kota baseline Jawa Tengah (2021–2024) |
| `GET` | `/api/alternatif/template-excel` | Mengunduh file `Template_Import_Alternatif_Stunting.xlsx` (2 *sheet*) |
| `POST` | `/api/alternatif/import-excel` | Mengimpor dataset `.xlsx`/`.xls` (*single-sheet* maupun *multi-sheet* tahunan) via `multipart/form-data` |

### Komputasi SPK & Ekspor Laporan (`backend/app/routers/spk.py`)

| Metode | Endpoint | Deskripsi |
| :---: | :--- | :--- |
| `GET` | `/api/spk/ahp/default-matrix` | Mengambil matriks perbandingan berpasangan aktif beserta hasil perhitungan AHP |
| `POST` | `/api/spk/ahp/calculate` | Menghitung bobot $W_j$, $\lambda_{\max}$, $CI$, $CR$, menyimpan ke DB, & menyinkronkan TOPSIS |
| `POST` | `/api/spk/ahp/reset-default` | Mengembalikan matriks AHP ke standar Saaty $6 \times 6$ |
| `POST` | `/api/spk/topsis/calculate` | Menjalankan algoritma TOPSIS terbaru & menyimpan peringkat ke tabel `hasil_topsis` |
| `GET` | `/api/spk/topsis/results` | Mengambil hasil pemeringkatan, ringkasan kategori, dan detail 5 tahap matriks TOPSIS |
| `GET` | `/api/spk/export/excel` | Mengunduh laporan pemeringkatan lengkap format `.xlsx` |
| `GET` | `/api/spk/export/pdf` | Mengunduh laporan resmi cetak format `.pdf` (*Landscape A4*) |

---

## Panduan Penggunaan Singkat (Alur 4 Langkah)

1. **Dashboard:** Tinjau ringkasan jumlah wilayah, status konsistensi AHP aktif, jumlah lokus **Kritis ($V_i \ge 0{,}667$)**, peta sebaran awal, serta tabel **Top 5 Lokus Titik Buta**. Klik tombol **Mulai Langkah 1** atau pilih langkah pada *stepper* interaktif.
2. **Langkah 1 — Kelola Kriteria:** Tinjau 6 kriteria standar (`C1`–`C6`). Bila ingin melakukan simulasi arah optimasi, gunakan tombol **Ubah Atribut** untuk mengganti tipe **Benefit** / **Cost**, atau **Reset Atribut Default** untuk kembali ke konfigurasi riset awal.
3. **Langkah 2 — Kelola Alternatif:** Periksa dataset 35 Kabupaten/Kota. Anda dapat menambah/mengedit wilayah (gunakan **Cari Koordinat Otomatis** untuk mengisi *latitude/longitude* via Nominatim OSM), mengunduh template `.xlsx`, atau mengimpor dataset Excel tahunan.
4. **Langkah 3 — Pembobotan AHP:** Atur skala kepentingan berpasangan Saaty (`1–9`) pada segitiga atas matriks, lalu klik **Hitung & Validasi Bobot AHP**. Sistem mewajibkan $CR \le 0{,}10$; jika melebihi batas, tombol ke tahap berikutnya akan terkunci hingga matriks diperbaiki atau direset ke standar Saaty.
5. **Langkah 4 — Proses TOPSIS & Hasil Pemeringkatan:**
   - Pada menu **Proses TOPSIS**, inspeksi 5 tab perhitungan (*Matriks X*, *Normalisasi R*, *Matriks Terbobot Y/V*, *Solusi Ideal A+/A-*, serta *Jarak D+/D- & Preferensi Vi*) atau picu **Hitung Ulang TOPSIS**.
   - Buka **Hasil Pemeringkatan** untuk memfilter wilayah (`Kritis`, `Sedang`, `Terkendali`), menjelajahi **Peta Sebaran Prioritas**, mengklik baris/marker untuk melihat **Modal Komparasi vs Rerata Jawa Tengah**, serta mengunduh laporan resmi **Excel (`.xlsx`)** dan **PDF**.

---

## Klaim, Batasan Sistem, & Disclaimer

1. **Sumber & Periode Data (2021–2024):**  
   Dataset bawaan merupakan data sekunder agregasi rata-rata 4 tahun (**2021–2024**) untuk 35 Kabupaten/Kota di Provinsi Jawa Tengah yang bersumber dari **SSGI**, **SKI**, **Profil Kesehatan Dinas Kesehatan Provinsi Jawa Tengah**, dan **BPS Provinsi Jawa Tengah**.
2. **Sifat Pendukung Keputusan (*Decision Support*):**  
   Hasil pemeringkatan dan klasifikasi titik buta bersifat pendukung keputusan (*decision support*) untuk membantu prioritas alokasi intervensi, bukan keputusan kebijakan mutlak—tetap memerlukan verifikasi lapangan dan pertimbangan pemangku kebijakan.
3. **Sensitivitas Bobot AHP ($CR \le 0{,}10$):**  
   Urutan peringkat dan skor preferensi $V_i$ sangat sensitif terhadap bobot prioritas yang dihasilkan dari matriks perbandingan berpasangan AHP, yang wajib memenuhi batas rasio konsistensi $CR \le 0{,}10$.
4. **Keterbatasan Faktor, Granularitas Peta, & Pembaruan Data:**  
   - Model hanya memperhitungkan kriteria kuantitatif yang tersedia di sistem dan belum mencakup faktor kualitatif seperti kondisi geografis ekstrem, budaya lokal, atau kendala fiskal daerah.
   - Visualisasi peta memplotkan titik koordinat representatif pada tingkat Kabupaten/Kota (bukan poligon batas administratif kecamatan/desa).
   - Pembaruan data indikator dilakukan secara manual melalui antarmuka sistem atau unggah Excel (*Import Excel*), tidak terintegrasi langsung dengan API data *real-time* kementerian/lembaga.

---

## Tim Pengembang & Kontak

Dikembangkan oleh:

- **Syahruramadan Kahar**
- **Risna Asri**

**Program Studi Teknik Komputer, Fakultas Teknik, Universitas Negeri Makassar (2026)**  
Korespondensi & Kontak: [`240210501012@student.unm.ac.id`](mailto:240210501012@student.unm.ac.id)
