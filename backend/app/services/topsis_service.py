# Mengimpor modul matematika standar Python (khususnya math.sqrt untuk akar kuadrat)
import math
# Mengimpor datetime untuk mencatat stempel waktu saat perhitungan TOPSIS selesai dijalankan
from datetime import datetime
# Mengimpor tipe data Python agar struktur input dan output fungsi terdefinisi jelas
from typing import List, Dict, Any, Optional
# Mengimpor skema output JSON (Pydantic) untuk membungkus hasil peringkat, ringkasan, dan tahapan TOPSIS
from app.models.schemas import (
    AlternatifBase,
    TopsisRankingItem,
    TopsisSummary,
    TopsisStepDetails,
    TopsisCalculationResult
)
# Mengimpor fungsi hitung_ahp sebagai cadangan bobot jika bobot dari database belum tersedia
from app.services.ahp_service import hitung_ahp

# Dataset cadangan (fallback) 35 Kabupaten/Kota di Jawa Tengah (agregasi rata-rata 2021-2024)
# Digunakan apabila parameter alternatives tidak dikirim dari database
DEFAULT_ALTERNATIF_DATA: List[Dict[str, Any]] = [
    {"kode": "A01", "wilayah": "Kabupaten Banjarnegara", "c1": 21.5000, "c2": 74.9250, "c3": 89.5500, "c4": 94.1775, "c5": 65.2750, "c6": 87.7825},
    {"kode": "A02", "wilayah": "Kabupaten Banyumas", "c1": 19.6750, "c2": 62.1500, "c3": 90.3250, "c4": 90.3675, "c5": 92.7750, "c6": 92.3550},
    {"kode": "A03", "wilayah": "Kabupaten Batang", "c1": 22.6500, "c2": 58.2750, "c3": 102.7250, "c4": 85.3200, "c5": 85.0250, "c6": 96.3150},
    {"kode": "A04", "wilayah": "Kabupaten Blora", "c1": 22.5500, "c2": 74.2250, "c3": 97.8750, "c4": 92.0250, "c5": 88.1750, "c6": 94.6975},
    {"kode": "A05", "wilayah": "Kabupaten Boyolali", "c1": 21.6750, "c2": 78.9250, "c3": 98.1250, "c4": 91.9925, "c5": 93.2500, "c6": 94.7425},
    {"kode": "A06", "wilayah": "Kabupaten Brebes", "c1": 25.0250, "c2": 72.1750, "c3": 92.6000, "c4": 50.7675, "c5": 89.9750, "c6": 91.4275},
    {"kode": "A07", "wilayah": "Kabupaten Cilacap", "c1": 17.4000, "c2": 83.9500, "c3": 92.3750, "c4": 87.1250, "c5": 86.5250, "c6": 91.5025},
    {"kode": "A08", "wilayah": "Kabupaten Demak", "c1": 15.3000, "c2": 69.7250, "c3": 104.1750, "c4": 94.2200, "c5": 91.0000, "c6": 94.6500},
    {"kode": "A09", "wilayah": "Kabupaten Grobogan", "c1": 18.6750, "c2": 60.6250, "c3": 95.7000, "c4": 58.9350, "c5": 88.0250, "c6": 81.8150},
    {"kode": "A10", "wilayah": "Kabupaten Jepara", "c1": 19.4250, "c2": 79.1000, "c3": 92.7000, "c4": 88.6025, "c5": 93.1250, "c6": 84.5475},
    {"kode": "A11", "wilayah": "Kabupaten Karanganyar", "c1": 19.5250, "c2": 60.8250, "c3": 92.0000, "c4": 97.3550, "c5": 99.4500, "c6": 98.7375},
    {"kode": "A12", "wilayah": "Kabupaten Kebumen", "c1": 19.4750, "c2": 76.4500, "c3": 94.4000, "c4": 93.2550, "c5": 90.8250, "c6": 87.0925},
    {"kode": "A13", "wilayah": "Kabupaten Kendal", "c1": 20.0750, "c2": 63.1500, "c3": 81.0250, "c4": 87.5875, "c5": 94.6000, "c6": 95.5575},
    {"kode": "A14", "wilayah": "Kabupaten Klaten", "c1": 19.8250, "c2": 85.9250, "c3": 90.6000, "c4": 95.3750, "c5": 93.5250, "c6": 98.7025},
    {"kode": "A15", "wilayah": "Kabupaten Kudus", "c1": 16.3750, "c2": 49.1500, "c3": 112.3250, "c4": 95.4375, "c5": 97.6750, "c6": 97.2050},
    {"kode": "A16", "wilayah": "Kabupaten Magelang", "c1": 23.9000, "c2": 77.0000, "c3": 100.5750, "c4": 90.2925, "c5": 92.6750, "c6": 94.8900},
    {"kode": "A17", "wilayah": "Kabupaten Pati", "c1": 19.6500, "c2": 73.5750, "c3": 97.1000, "c4": 97.8425, "c5": 88.8000, "c6": 97.6575},
    {"kode": "A18", "wilayah": "Kabupaten Pekalongan", "c1": 22.7750, "c2": 72.4750, "c3": 87.7250, "c4": 93.8150, "c5": 84.6750, "c6": 95.0875},
    {"kode": "A19", "wilayah": "Kabupaten Pemalang", "c1": 19.7250, "c2": 57.0000, "c3": 100.6500, "c4": 37.4625, "c5": 90.4000, "c6": 95.6900},
    {"kode": "A20", "wilayah": "Kabupaten Purbalingga", "c1": 22.9750, "c2": 73.1500, "c3": 96.4750, "c4": 91.1850, "c5": 90.9000, "c6": 86.2125},
    {"kode": "A21", "wilayah": "Kabupaten Purworejo", "c1": 18.1250, "c2": 87.7000, "c3": 92.4000, "c4": 94.8250, "c5": 78.5000, "c6": 89.0975},
    {"kode": "A22", "wilayah": "Kabupaten Rembang", "c1": 19.5750, "c2": 84.5750, "c3": 100.3750, "c4": 94.7325, "c5": 95.5000, "c6": 95.7475},
    {"kode": "A23", "wilayah": "Kabupaten Semarang", "c1": 17.1000, "c2": 48.8750, "c3": 85.4500, "c4": 80.1725, "c5": 93.6500, "c6": 96.8475},
    {"kode": "A24", "wilayah": "Kabupaten Sragen", "c1": 19.3250, "c2": 66.9500, "c3": 92.6500, "c4": 79.0825, "c5": 95.7250, "c6": 97.9425},
    {"kode": "A25", "wilayah": "Kabupaten Sukoharjo", "c1": 20.2250, "c2": 71.8500, "c3": 87.7250, "c4": 95.5425, "c5": 99.0500, "c6": 99.0800},
    {"kode": "A26", "wilayah": "Kabupaten Tegal", "c1": 21.9250, "c2": 73.9500, "c3": 98.0500, "c4": 97.3600, "c5": 94.9500, "c6": 98.6600},
    {"kode": "A27", "wilayah": "Kabupaten Temanggung", "c1": 25.4500, "c2": 70.2500, "c3": 87.2500, "c4": 80.3450, "c5": 86.5500, "c6": 95.4125},
    {"kode": "A28", "wilayah": "Kabupaten Wonogiri", "c1": 16.6500, "c2": 54.2250, "c3": 86.4750, "c4": 82.1450, "c5": 90.7000, "c6": 96.7550},
    {"kode": "A29", "wilayah": "Kabupaten Wonosobo", "c1": 25.9750, "c2": 72.4750, "c3": 94.8250, "c4": 95.4425, "c5": 67.8000, "c6": 93.9425},
    {"kode": "A30", "wilayah": "Kota Magelang", "c1": 14.4750, "c2": 51.3000, "c3": 82.1750, "c4": 96.2900, "c5": 89.6250, "c6": 99.9100},
    {"kode": "A31", "Kota Pekalongan": "Kota Pekalongan", "wilayah": "Kota Pekalongan", "c1": 22.8000, "c2": 66.7250, "c3": 102.9250, "c4": 96.7025, "c5": 97.6500, "c6": 99.3475},
    {"kode": "A32", "wilayah": "Kota Salatiga", "c1": 15.0750, "c2": 51.4000, "c3": 98.5500, "c4": 96.0375, "c5": 94.6750, "c6": 98.6275},
    {"kode": "A33", "wilayah": "Kota Semarang", "c1": 14.6500, "c2": 79.2750, "c3": 96.7500, "c4": 97.5550, "c5": 98.9750, "c6": 99.3825},
    {"kode": "A34", "wilayah": "Kota Surakarta", "c1": 17.2000, "c2": 79.4750, "c3": 113.4750, "c4": 97.5425, "c5": 97.5000, "c6": 99.3450},
    {"kode": "A35", "wilayah": "Kota Tegal", "c1": 20.2500, "c2": 60.9250, "c3": 92.4750, "c4": 90.5325, "c5": 96.3500, "c6": 99.7675}
]

# Membersihkan key typo ("Kota Pekalongan") pada baris A31 agar struktur dictionary seragam
for item in DEFAULT_ALTERNATIF_DATA:
    if "Kota Pekalongan" in item:
        del item["Kota Pekalongan"]


# Fungsi klasifikasi status titik buta berdasarkan ambang batas (threshold) nilai preferensi Vi (rentang 0..1)
def tentukan_kategori(vi: float) -> str:
    if vi >= 0.667:                                    # Sepertiga teratas (0.667 - 1.000) -> Darurat / Kritis
        return "Kritis (Prioritas Utama)"
    elif vi >= 0.333:                                  # Sepertiga tengah (0.333 - 0.666) -> Sedang
        return "Sedang (Dipertimbangkan)"
    else:                                              # Sepertiga bawah (< 0.333) -> Aman / Terkendali
        return "Terkendali (Tidak Layak Intervensi Utama)"


# Metadata 6 kriteria bawaan (C1 bertipe benefit, C2-C6 bertipe cost) beserta bobot AHP default
DEFAULT_KRITERIA_META: List[Dict[str, Any]] = [
    {"kode": "C1", "nama": "Prevalensi Stunting", "satuan": "%", "atribut": "benefit", "bobot_ahp": 0.35506445349030075},
    {"kode": "C2", "nama": "ASI Eksklusif", "satuan": "%", "atribut": "cost", "bobot_ahp": 0.21974355572118523},
    {"kode": "C3", "nama": "Imunisasi Dasar Lengkap", "satuan": "%", "atribut": "cost", "bobot_ahp": 0.12186489074146506},
    {"kode": "C4", "nama": "TTD Ibu Hamil", "satuan": "%", "atribut": "cost", "bobot_ahp": 0.10797600185257618},
    {"kode": "C5", "nama": "Akses Sanitasi Layak", "satuan": "%", "atribut": "cost", "bobot_ahp": 0.10797600185257618},
    {"kode": "C6", "nama": "Akses Air Minum Layak", "satuan": "%", "atribut": "cost", "bobot_ahp": 0.08737509634189655},
]


# Fungsi pembantu untuk mengambil nilai kriteria dari 1 baris data wilayah (mendukung c1-c6 maupun extra_nilai)
def _extract_criteria_value(row: Dict[str, Any], kode: str) -> float:
    k_lower = kode.lower()                                     # Ubah kode jadi huruf kecil (misal "C1" -> "c1")
    if k_lower in row and row[k_lower] is not None:            # Cek langsung di kolom utama c1..c6
        return float(row[k_lower])
    extra = row.get("extra_nilai")                             # Jika tidak ada, cek di kolom JSON extra_nilai (untuk C7+)
    if isinstance(extra, dict):
        if k_lower in extra and extra[k_lower] is not None:
            return float(extra[k_lower])
        if kode.upper() in extra and extra[kode.upper()] is not None:
            return float(extra[kode.upper()])
    return 0.0                                                 # Jika kosong/None, kembalikan 0.0 agar tidak error


def hitung_topsis(
    alternatives: Optional[List[Dict[str, Any]]] = None,
    weights: Optional[List[float]] = None,
    criteria: Optional[List[Dict[str, Any]]] = None
) -> TopsisCalculationResult:
    # --- TAHAP 0: PERSIAPAN KRITERIA, BOBOT AHP, & DATA ALTERNATIF ---
    # 1. Pakai daftar kriteria dari database jika tersedia; jika kosong, pakai DEFAULT_KRITERIA_META
    active_criteria = criteria if criteria and len(criteria) > 0 else DEFAULT_KRITERIA_META
    n = len(active_criteria)                                   # n = jumlah kriteria aktif (default 6)

    # 2. Tentukan vektor bobot kriteria (weights_arr)
    if weights is not None and len(weights) == n:
        weights_arr = [float(w) for w in weights]              # Pakai bobot input langsung jika ukurannya cocok
    else:
        db_weights = [float(c.get("bobot_ahp") or 0.0) for c in active_criteria]
        total_w = sum(db_weights)
        if total_w > 0:
            # Pakai bobot dari database; normalisasi otomatis (w / total_w) jika totalnya melenceng dari 1.0
            weights_arr = [w / total_w if abs(total_w - 1.0) > 1e-3 else w for w in db_weights]
        elif n == 6:
            # Jika bobot DB masih 0 dan ada 6 kriteria, hitung otomatis dari matriks AHP default
            ahp_res = hitung_ahp()
            weights_arr = [float(w) for w in ahp_res.weights]
        else:
            # Cadangan terakhir: bagi bobot sama rata (1/n)
            weights_arr = [1.0 / n for _ in range(n)]

    # 3. Siapkan daftar wilayah (alternatif); pastikan setiap item berbentuk dictionary Python
    if not alternatives:
        data_list = [dict(d) for d in DEFAULT_ALTERNATIF_DATA]
    else:
        data_list = [
            d if isinstance(d, dict) else d.dict()
            for d in alternatives
        ]

    m = len(data_list)                                         # m = jumlah wilayah/alternatif (default 35)
    if m == 0:
        raise ValueError("Data alternatif tidak boleh kosong.") # Tolak jika tidak ada data wilayah

    # --- TAHAP 1: PEMBENTUKAN MATRIKS KEPUTUSAN (X) ---
    # Susun matriks mentah berukuran m x n (baris = wilayah, kolom = kriteria)
    matrix_raw = [
        [_extract_criteria_value(row, c["kode"]) for c in active_criteria]
        for row in data_list
    ]

    # Konversi nilai persen ke bentuk desimal (/ 100) agar selaras dengan Excel/Notebook penelitian
    X = [[val / 100.0 for val in row] for row in matrix_raw]

    # --- TAHAP 2: MATRIKS TERNORMALISASI EUCLIDEAN (R) ---
    # Hitung pembagi tiap kolom j: d_j = sqrt(sum(X_ij^2))
    divisors = []
    for j in range(n):
        col_sq_sum = sum(X[i][j] ** 2 for i in range(m))       # Jumlah kuadrat seluruh nilai di kolom j
        d = math.sqrt(col_sq_sum)                              # Akar kuadratnya
        divisors.append(d if d != 0 else 1.0)                  # Pengaman != 0 agar tidak error pembagian nol

    # Bagi setiap elemen X[i][j] dengan pembagi kolomnya -> R_ij = X_ij / d_j
    R = [[X[i][j] / divisors[j] for j in range(n)] for i in range(m)]

    # --- TAHAP 3: MATRIKS TERNORMALISASI TERBOBOT (V / Y) ---
    # Kalikan setiap elemen R[i][j] dengan bobot AHP kriteria ke-j -> V_ij = R_ij * w_j
    V = [[R[i][j] * weights_arr[j] for j in range(n)] for i in range(m)]

    # --- TAHAP 4: SOLUSI IDEAL POSITIF (A+) & NEGATIF (A-) ---
    # Siapkan wadah daftar solusi ideal sepanjang n kriteria
    A_pos = [0.0] * n
    A_neg = [0.0] * n

    for j in range(n):
        atribut = str(active_criteria[j].get("atribut", "cost")).lower() # Cek atribut kriteria: 'benefit' atau 'cost'
        col_vals = [V[i][j] for i in range(m)]                           # Ambil seluruh nilai terbobot pada kolom j
        if atribut == "benefit":
            # Benefit (C1 Stunting): angka makin besar = makin darurat, jadi A+ = max dan A- = min
            A_pos[j] = max(col_vals)
            A_neg[j] = min(col_vals)
        else:
            # Cost (C2-C6 Layanan): angka makin kecil = makin defisit/buta, jadi A+ = min dan A- = max
            A_pos[j] = min(col_vals)
            A_neg[j] = max(col_vals)

    # --- TAHAP 5: JARAK EUCLIDEAN (D+ DAN D-) ---
    # D+ = jarak wilayah ke profil paling kritis (A+): sqrt(sum((V_ij - A_pos_j)^2))
    D_pos = [
        math.sqrt(sum((V[i][j] - A_pos[j]) ** 2 for j in range(n)))
        for i in range(m)
    ]
    # D- = jarak wilayah ke profil paling terkendali (A-): sqrt(sum((V_ij - A_neg_j)^2))
    D_neg = [
        math.sqrt(sum((V[i][j] - A_neg[j]) ** 2 for j in range(n)))
        for i in range(m)
    ]

    # --- TAHAP 6: NILAI PREFERENSI (Vi) ---
    # Hitung kedekatan relatif: Vi = D- / (D+ + D-), semakin dekat ke 1 berarti semakin prioritas
    V_score = []
    for i in range(m):
        denom = D_pos[i] + D_neg[i]                            # Penyebut = D+ + D-
        V_score.append(D_neg[i] / denom if denom != 0 else 0.0) # Pengaman jika denom == 0 (misal hanya 1 data)

    # --- TAHAP 7: PENGGABUNGAN DATA, KLASIFIKASI, & PERANGKINGAN ---
    items: List[Dict[str, Any]] = []
    for i in range(m):
        vi_val = float(V_score[i])
        kategori_val = tentukan_kategori(vi_val)               # Tentukan label Kritis / Sedang / Terkendali
        # Peta nilai mentah per kode kriteria (misal {"C1": 25.025, ...})
        nilai_map = {
            active_criteria[j]["kode"]: float(matrix_raw[i][j])
            for j in range(n)
        }
        # Gabungkan identitas wilayah, nilai indikator, koordinat peta, dan hasil skor TOPSIS
        items.append({
            "kode": str(data_list[i].get("kode", f"A{i+1:02d}")),
            "wilayah": str(data_list[i].get("wilayah", f"Wilayah {i+1}")),
            "c1": float(data_list[i].get("c1", 0.0) or 0.0),
            "c2": float(data_list[i].get("c2", 0.0) or 0.0),
            "c3": float(data_list[i].get("c3", 0.0) or 0.0),
            "c4": float(data_list[i].get("c4", 0.0) or 0.0),
            "c5": float(data_list[i].get("c5", 0.0) or 0.0),
            "c6": float(data_list[i].get("c6", 0.0) or 0.0),
            "latitude": float(data_list[i]["latitude"]) if data_list[i].get("latitude") is not None else None,
            "longitude": float(data_list[i]["longitude"]) if data_list[i].get("longitude") is not None else None,
            "nilai_kriteria": nilai_map,
            "d_pos": float(D_pos[i]),
            "d_neg": float(D_neg[i]),
            "vi": vi_val,
            "kategori": kategori_val
        })

    # Urutkan semua wilayah dari nilai Vi terbesar ke terkecil (reverse=True)
    items_sorted = sorted(items, key=lambda x: x["vi"], reverse=True)
    # Berikan nomor peringkat mulai dari 1 (prioritas utama) sampai m
    for idx, it in enumerate(items_sorted):
        it["ranking"] = idx + 1

    # Konversi tiap item dictionary ke objek skema TopsisRankingItem
    rankings = [TopsisRankingItem(**it) for it in items_sorted]

    # --- TAHAP 8: RINGKASAN KATEGORI & PEMBUNGKUSAN OUTPUT ---
    # Hitung total wilayah yang masuk ke masing-masing kategori
    tot_kritis = sum(1 for r in rankings if "Kritis" in r.kategori)
    tot_sedang = sum(1 for r in rankings if "Sedang" in r.kategori)
    tot_terkendali = sum(1 for r in rankings if "Terkendali" in r.kategori)

    # Bungkus angka ringkasan untuk kartu statistik Dashboard
    summary = TopsisSummary(
        total_wilayah=len(rankings),
        total_kritis=tot_kritis,
        total_sedang=tot_sedang,
        total_terkendali=tot_terkendali
    )

    # Susun metadata kriteria beserta bobot final yang digunakan dalam perhitungan ini
    criteria_info = [
        {
            "kode": c.get("kode"),
            "nama": c.get("nama"),
            "satuan": c.get("satuan", "%"),
            "atribut": str(c.get("atribut", "cost")).lower(),
            "bobot": float(weights_arr[idx])
        }
        for idx, c in enumerate(active_criteria)
    ]

    # Simpan seluruh matriks perantara (divisors, R, V, A+, A-) agar bisa ditampilkan di halaman Proses TOPSIS
    steps = TopsisStepDetails(
        divisors=[float(x) for x in divisors],
        weights=[float(w) for w in weights_arr],
        a_pos=[float(x) for x in A_pos],
        a_neg=[float(x) for x in A_neg],
        normalized_matrix_r=[[float(c) for c in row] for row in R],
        weighted_matrix_v=[[float(c) for c in row] for row in V],
        criteria_info=criteria_info
    )

    # Kembalikan paket hasil lengkap TOPSIS beserta stempel waktu komputasi
    return TopsisCalculationResult(
        rankings=rankings,
        summary=summary,
        steps=steps,
        computed_at=datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    )