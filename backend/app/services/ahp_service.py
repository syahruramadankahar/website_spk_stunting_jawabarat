from typing import List, Dict, Any, Optional
from app.models.schemas import AhpCalculationResult

# Matriks Perbandingan Berpasangan Default (6x6) sesuai ACC Dosen
DEFAULT_AHP_MATRIX: List[List[float]] = [
    [1.0,    2.0,    3.0, 3.0, 3.0, 4.0],
    [0.5,    1.0,    2.0, 2.0, 2.0, 3.0],
    [0.3333, 0.5,    1.0, 1.0, 1.0, 2.0],
    [0.3333, 0.5,    1.0, 1.0, 1.0, 1.0],
    [0.3333, 0.5,    1.0, 1.0, 1.0, 1.0],
    [0.25,   0.3333, 0.5, 1.0, 1.0, 1.0]
]

# Random Index (RI) standar Saaty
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

KRITERIA_CODES = ["C1", "C2", "C3", "C4", "C5", "C6"]


def hitung_ahp(
    matrix_input: Optional[List[List[float]]] = None,
    kriteria_codes: Optional[List[str]] = None
) -> AhpCalculationResult:
    """
    Menghitung bobot prioritas AHP dan uji konsistensi (CR) secara adaptif (NxN)
    menggunakan Python murni tanpa numpy.
    Algoritma:
      1. Hitung jumlah tiap kolom (col_sums).
      2. Normalisasi matriks: elemen matriks dibagi jumlah kolomnya.
      3. Hitung bobot prioritas (Eigen Vector): rata-rata tiap baris ternormalisasi.
      4. Hitung lambda_max, CI, dan CR sesuai tabel Random Index (RI) untuk n kriteria.
    """
    if matrix_input is None:
        raw_matrix = [list(row) for row in DEFAULT_AHP_MATRIX]
    else:
        raw_matrix = [[float(cell) for cell in row] for row in matrix_input]

    n = len(raw_matrix)
    if n == 0:
        raise ValueError("Matriks perbandingan tidak boleh kosong.")
    if any(len(row) != n for row in raw_matrix):
        raise ValueError("Matriks perbandingan harus bujursangkar (persegi NxN).")

    if kriteria_codes and len(kriteria_codes) == n:
        codes = [str(c) for c in kriteria_codes]
    else:
        codes = [KRITERIA_CODES[i] if i < len(KRITERIA_CODES) else f"C{i+1}" for i in range(n)]

    # 1. Jumlah per kolom
    col_sums = [sum(raw_matrix[i][j] for i in range(n)) for j in range(n)]

    # 2. Normalisasi matriks AHP
    norm_matrix = [
        [raw_matrix[i][j] / col_sums[j] if col_sums[j] != 0 else 0.0 for j in range(n)]
        for i in range(n)
    ]

    # 3. Bobot prioritas (Eigen Vector)
    weights = [sum(norm_matrix[i]) / n for i in range(n)]

    # 4. Uji Konsistensi (Consistency Ratio / CR)
    if n <= 2:
        lambda_max = float(n)
        ci = 0.0
        ri = 0.0
        cr = 0.0
    else:
        eigen_values = []
        for i in range(n):
            row_dot = sum(raw_matrix[i][j] * weights[j] for j in range(n))
            w_i = weights[i]
            eigen_values.append(row_dot / w_i if w_i != 0 else 0.0)

        lambda_max = sum(eigen_values) / n
        ci = (lambda_max - n) / (n - 1)
        ri = RANDOM_INDEX.get(n, 1.59)
        cr = ci / ri if ri > 0 else 0.0

    is_consistent = cr <= 0.1
    status_label = (
        "KONSISTEN (Bobot valid dan siap digunakan untuk TOPSIS)"
        if is_consistent
        else "TIDAK KONSISTEN (Perlu merevisi input matriks perbandingan)"
    )

    weights_dict = {
        codes[i]: float(weights[i])
        for i in range(n)
    }

    return AhpCalculationResult(
        matrix=raw_matrix,
        col_sums=[float(x) for x in col_sums],
        normalized_matrix=[[float(cell) for cell in row] for row in norm_matrix],
        weights=[float(w) for w in weights],
        weights_dict=weights_dict,
        lambda_max=float(lambda_max),
        ci=float(ci),
        ri=float(ri),
        cr=float(cr),
        is_consistent=is_consistent,
        status_label=status_label,
        kriteria_codes=codes
    )
