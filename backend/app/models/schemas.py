from typing import List, Dict, Optional, Any
from pydantic import BaseModel, Field

# ---------------------------------------------------------------------------
# KRITERIA SCHEMAS
# ---------------------------------------------------------------------------
class KriteriaBase(BaseModel):
    kode: str = Field(..., description="Kode kriteria (C1-C6)")
    nama: str = Field(..., description="Nama indikator kriteria")
    satuan: str = Field(default="%", description="Satuan nilai")
    atribut: str = Field(..., description="Atribut kriteria: 'benefit' atau 'cost'")
    bobot_ahp: Optional[float] = Field(default=0.0, description="Bobot prioritas hasil AHP")
    urutan: int = Field(..., description="Urutan kriteria")
    deskripsi: Optional[str] = Field(default="", description="Penjelasan indikator")

class KriteriaCreate(KriteriaBase):
    pass

class KriteriaUpdate(BaseModel):
    nama: Optional[str] = None
    satuan: Optional[str] = None
    atribut: Optional[str] = None
    bobot_ahp: Optional[float] = None
    urutan: Optional[int] = None
    deskripsi: Optional[str] = None

class KriteriaResponse(KriteriaBase):
    id: Optional[int] = None

    class Config:
        from_attributes = True


# ---------------------------------------------------------------------------
# ALTERNATIF SCHEMAS (35 KABUPATEN/KOTA)
# ---------------------------------------------------------------------------
class AlternatifBase(BaseModel):
    kode: str = Field(..., description="Kode alternatif (misal A01-A35)")
    wilayah: str = Field(..., description="Nama Kabupaten / Kota")
    c1: float = Field(..., description="Prevalensi Stunting (%) [Benefit]")
    c2: float = Field(..., description="ASI Eksklusif (%) [Cost]")
    c3: float = Field(..., description="Imunisasi Dasar Lengkap (%) [Cost]")
    c4: float = Field(..., description="TTD Ibu Hamil (%) [Cost]")
    c5: float = Field(..., description="Akses Sanitasi Layak (%) [Cost]")
    c6: float = Field(..., description="Akses Air Minum Layak (%) [Cost]")

class AlternatifCreate(AlternatifBase):
    pass

class AlternatifUpdate(BaseModel):
    kode: Optional[str] = None
    wilayah: Optional[str] = None
    c1: Optional[float] = None
    c2: Optional[float] = None
    c3: Optional[float] = None
    c4: Optional[float] = None
    c5: Optional[float] = None
    c6: Optional[float] = None

class AlternatifResponse(AlternatifBase):
    id: Optional[int] = None

    class Config:
        from_attributes = True


# ---------------------------------------------------------------------------
# AHP SCHEMAS
# ---------------------------------------------------------------------------
class AhpMatrixRequest(BaseModel):
    matrix: List[List[float]] = Field(..., description="Matriks perbandingan berpasangan 6x6")

class AhpCalculationResult(BaseModel):
    matrix: List[List[float]]
    col_sums: List[float]
    normalized_matrix: List[List[float]]
    weights: List[float]
    weights_dict: Dict[str, float]
    lambda_max: float
    ci: float
    ri: float
    cr: float
    is_consistent: bool
    status_label: str
    kriteria_codes: List[str] = ["C1", "C2", "C3", "C4", "C5", "C6"]


# ---------------------------------------------------------------------------
# TOPSIS SCHEMAS
# ---------------------------------------------------------------------------
class TopsisCalculateRequest(BaseModel):
    weights: Optional[List[float]] = Field(
        default=None,
        description="Bobot kriteria opsional (6 elemen). Jika null, memakai bobot AHP default."
    )
    alternatives: Optional[List[AlternatifBase]] = Field(
        default=None,
        description="Daftar alternatif custom opsional. Jika null, menggunakan data alternatif aktif."
    )

class TopsisRankingItem(BaseModel):
    ranking: int
    wilayah: str
    kode: str
    c1: float
    c2: float
    c3: float
    c4: float
    c5: float
    c6: float
    d_pos: float
    d_neg: float
    vi: float
    kategori: str

class TopsisSummary(BaseModel):
    total_wilayah: int
    total_kritis: int
    total_sedang: int
    total_terkendali: int

class TopsisStepDetails(BaseModel):
    divisors: List[float]
    weights: List[float]
    a_pos: List[float]
    a_neg: List[float]
    normalized_matrix_r: List[List[float]]
    weighted_matrix_v: List[List[float]]

class TopsisCalculationResult(BaseModel):
    rankings: List[TopsisRankingItem]
    summary: TopsisSummary
    steps: TopsisStepDetails
    computed_at: str
