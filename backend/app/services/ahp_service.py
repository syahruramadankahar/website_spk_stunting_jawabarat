import numpy as np
from typing import List, Dict, Any, Tuple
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
# n:  1     2     3     4     5     6     7     8     9    10
# RI: 0.00, 0.00, 0.58, 0.90, 1.12, 1.24, 1.32, 1.41, 1.45, 1.49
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
    10: 1.49
}

KRITERIA_CODES = ["C1", "C2", "C3", "C4", "C5", "C6"]


def hitung_ahp(matrix_input: List[List[float]] = None) -> AhpCalculationResult:
    """
    Menghitung bobot prioritas AHP dan uji konsistensi (CR).
    Algoritma:
      1. Hitung jumlah tiap kolom (col_sums).
      2. Normalisasi matriks: elemen matriks dibagi jumlah kolomnya.
      3. Hitung bobot prioritas (Eigen Vector): rata-rata tiap baris ternormalisasi.
      4. Hitung lambda_max, CI, dan CR dengan RI=1.24 untuk n=6.
    """
    if matrix_input is None:
        raw_matrix = np.array(DEFAULT_AHP_MATRIX, dtype=float)
    else:
        raw_matrix = np.array(matrix_input, dtype=float)

    n = raw_matrix.shape[0]
    if n != raw_matrix.shape[1]:
        raise ValueError("Matriks perbandingan harus bujursangkar (persegi).")

    # 1. Jumlah per kolom
    col_sums = raw_matrix.sum(axis=0)

    # 2. Normalisasi matriks AHP
    norm_matrix = raw_matrix / col_sums

    # 3. Bobot prioritas (Eigen Vector)
    weights = norm_matrix.mean(axis=1)

    # 4. Uji Konsistensi (Consistency Ratio / CR)
    eigen_values = raw_matrix.dot(weights) / weights
    lambda_max = float(eigen_values.mean())

    ci = float((lambda_max - n) / (n - 1)) if n > 1 else 0.0
    ri = RANDOM_INDEX.get(n, 1.24)
    cr = float(ci / ri) if ri > 0 else 0.0

    is_consistent = cr <= 0.1
    status_label = (
        "KONSISTEN (Bobot valid dan siap digunakan untuk TOPSIS)"
        if is_consistent
        else "TIDAK KONSISTEN (Perlu merevisi input matriks perbandingan)"
    )

    weights_dict = {
        KRITERIA_CODES[i]: float(weights[i])
        for i in range(min(n, len(KRITERIA_CODES)))
    }

    return AhpCalculationResult(
        matrix=raw_matrix.tolist(),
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
        kriteria_codes=KRITERIA_CODES[:n]
    )
