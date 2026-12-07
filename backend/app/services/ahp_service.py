# Mengimpor tipe data Python agar struktur input dan output fungsi jelas
from typing import List, Dict, Any, Optional
# Mengimpor skema output JSON (Pydantic) untuk membungkus hasil perhitungan AHP
from app.models.schemas import AhpCalculationResult

# Matriks Perbandingan Berpasangan bawaan (6x6) untuk C1-C6
# Diagonal bernilai 1.0; segitiga bawah adalah kebalikan (1/x) dari segitiga atas
DEFAULT_AHP_MATRIX: List[List[float]] = [
    [1.0,    2.0,    3.0, 3.0, 3.0, 4.0],  # C1 dibandingkan terhadap C1..C6
    [0.5,    1.0,    2.0, 2.0, 2.0, 3.0],  # C2 dibandingkan terhadap C1..C6
    [0.3333, 0.5,    1.0, 1.0, 1.0, 2.0],  # C3 dibandingkan terhadap C1..C6
    [0.3333, 0.5,    1.0, 1.0, 1.0, 1.0],  # C4 dibandingkan terhadap C1..C6
    [0.3333, 0.5,    1.0, 1.0, 1.0, 1.0],  # C5 dibandingkan terhadap C1..C6
    [0.25,   0.3333, 0.5, 1.0, 1.0, 1.0]   # C6 dibandingkan terhadap C1..C6
]

# Tabel konstanta Random Index (RI) standar Saaty berdasarkan jumlah kriteria (n)
# Untuk 6 kriteria, nilai RI yang digunakan adalah 1.24
RANDOM_INDEX: Dict[int, float] = {
    1: 0.00,
    2: 0.00,
    3: 0.58,
    4: 0.90,
    5: 1.12,
    6: 1.24,
    7: 1.32,
    8: 1.41,
    9: 1.45,
    10: 1.49,
    11: 1.51,
    12: 1.48,
    13: 1.56,
    14: 1.57,
    15: 1.59,
}

# Daftar label kode kriteria bawaan
KRITERIA_CODES = ["C1", "C2", "C3", "C4", "C5", "C6"]


def hitung_ahp(
    matrix_input: Optional[List[List[float]]] = None,
    kriteria_codes: Optional[List[str]] = None
) -> AhpCalculationResult:
    # --- TAHAP 0: PERSIAPAN & VALIDASI INPUT ---
    # Jika tidak ada matriks dari user, salin matriks default; jika ada, ubah semua angka ke float
    if matrix_input is None:
        raw_matrix = [list(row) for row in DEFAULT_AHP_MATRIX]
    else:
        raw_matrix = [[float(cell) for cell in row] for row in matrix_input]

    # Hitung ukuran matriks (n = jumlah kriteria)
    n = len(raw_matrix)
    # Validasi: tolak jika matriks kosong
    if n == 0:
        raise ValueError("Matriks perbandingan tidak boleh kosong.")
    # Validasi: tolak jika jumlah kolom di tiap baris tidak sama dengan jumlah baris (harus persegi NxN)
    if any(len(row) != n for row in raw_matrix):
        raise ValueError("Matriks perbandingan harus bujursangkar (persegi NxN).")

    # Siapkan label kode kriteria (pakai input jika cocok, atau otomatis C1..Cn)
    if kriteria_codes and len(kriteria_codes) == n:
        codes = [str(c) for c in kriteria_codes]
    else:
        codes = [KRITERIA_CODES[i] if i < len(KRITERIA_CODES) else f"C{i+1}" for i in range(n)]

    # --- TAHAP 1: PENJUMLAHAN TIAP KOLOM ---
    # Menjumlahkan elemen ke bawah pada setiap kolom j (rumus: sum(a_ij) untuk tiap kolom)
    col_sums = [sum(raw_matrix[i][j] for i in range(n)) for j in range(n)]

    # --- TAHAP 2: NORMALISASI MATRIKS AHP ---
    # Membagi setiap elemen matriks dengan jumlah kolomnya (pengaman != 0 agar tidak error bagi nol)
    norm_matrix = [
        [raw_matrix[i][j] / col_sums[j] if col_sums[j] != 0 else 0.0 for j in range(n)]
        for i in range(n)
    ]

    # --- TAHAP 3: HITUNG BOBOT PRIORITAS (EIGEN VECTOR) ---
    # Menghitung rata-rata tiap baris dari matriks ternormalisasi (total semua bobot selalu = 1.0)
    weights = [sum(norm_matrix[i]) / n for i in range(n)]

    # --- TAHAP 4: UJI KONSISTENSI (LAMBDA MAX, CI, & CR) ---
    # Matriks 1x1 atau 2x2 secara teori selalu konsisten, jadi langsung set CI=0 dan CR=0
    if n <= 2:
        lambda_max = float(n)
        ci = 0.0
        ri = 0.0
        cr = 0.0
    else:
        eigen_values = []
        for i in range(n):
            # Perkalian baris matriks awal dengan vektor bobot (Weighted Sum Vector)
            row_dot = sum(raw_matrix[i][j] * weights[j] for j in range(n))
            w_i = weights[i]
            # Membagi hasil perkalian baris dengan bobot baris itu sendiri
            eigen_values.append(row_dot / w_i if w_i != 0 else 0.0)

        # Lambda max = rata-rata dari seluruh nilai rasio eigen
        lambda_max = sum(eigen_values) / n
        # Consistency Index: CI = (lambda_max - n) / (n - 1)
        ci = (lambda_max - n) / (n - 1)
        # Ambil nilai Random Index (RI) sesuai jumlah kriteria n (default 1.59 jika n > 15)
        ri = RANDOM_INDEX.get(n, 1.59)
        # Consistency Ratio: CR = CI / RI
        cr = ci / ri if ri > 0 else 0.0

    # --- TAHAP 5: VALIDASI STATUS & PEMBUNGKUSAN HASIL ---
    # Syarat sah AHP Saaty: dinyatakan konsisten (True) jika CR <= 0.10 (10%)
    is_consistent = cr <= 0.1
    # Pesan status yang akan ditampilkan pada antarmuka web
    status_label = (
        "KONSISTEN (Bobot valid dan siap digunakan untuk TOPSIS)"
        if is_consistent
        else "TIDAK KONSISTEN (Perlu merevisi input matriks perbandingan)"
    )

    # Pasangkan kode kriteria dengan bobotnya dalam bentuk dictionary (misal {"C1": 0.3551, ...})
    weights_dict = {
        codes[i]: float(weights[i])
        for i in range(n)
    }

    # Kembalikan seluruh hasil perhitungan ke router/API dalam format AhpCalculationResult
    return AhpCalculationResult(
        matrix=raw_matrix,                                                      # Matriks perbandingan awal
        col_sums=[float(x) for x in col_sums],                                  # Total per kolom
        normalized_matrix=[[float(cell) for cell in row] for row in norm_matrix], # Matriks hasil normalisasi
        weights=[float(w) for w in weights],                                    # Daftar bobot prioritas
        weights_dict=weights_dict,                                              # Peta kode -> bobot
        lambda_max=float(lambda_max),                                           # Nilai eigen maksimum
        ci=float(ci),                                                           # Consistency Index
        ri=float(ri),                                                           # Random Index
        cr=float(cr),                                                           # Consistency Ratio
        is_consistent=is_consistent,                                            # Status True/False (CR <= 0.1)
        status_label=status_label,                                              # Teks keterangan konsistensi
        kriteria_codes=codes                                                    # Daftar kode kriteria aktif
    )