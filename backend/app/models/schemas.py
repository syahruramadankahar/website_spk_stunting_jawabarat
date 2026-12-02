from typing import List, Dict, Optional, Any
from pydantic import BaseModel, Field

# ---------------------------------------------------------------------------
# KRITERIA SCHEMAS
# ---------------------------------------------------------------------------
class KriteriaBase(BaseModel):
    kode: str = Field(..., description="Kode kriteria (misal C1-C6 atau C7)")
    nama: str = Field(..., description="Nama indikator kriteria")
    satuan: str = Field(default="%", description="Satuan nilai")
    atribut: str = Field(..., description="Atribut kriteria: 'benefit' atau 'cost'")
    bobot_ahp: Optional[float] = Field(default=0.0, description="Bobot prioritas hasil AHP")
    urutan: Optional[int] = Field(default=None, description="Urutan kriteria")
    deskripsi: Optional[str] = Field(default="", description="Penjelasan indikator")

class KriteriaCreate(KriteriaBase):
    pass

class KriteriaUpdate(BaseModel):
    atribut: Optional[str] = None
    tipe: Optional[str] = None
    jenis: Optional[str] = None
    nama: Optional[str] = None
    satuan: Optional[str] = None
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
    c1: float = Field(default=0.0, description="Prevalensi Stunting (%) [Benefit]")
    c2: float = Field(default=0.0, description="ASI Eksklusif (%) [Cost]")
    c3: float = Field(default=0.0, description="Imunisasi Dasar Lengkap (%) [Cost]")
    c4: float = Field(default=0.0, description="TTD Ibu Hamil (%) [Cost]")
    c5: float = Field(default=0.0, description="Akses Sanitasi Layak (%) [Cost]")
    c6: float = Field(default=0.0, description="Akses Air Minum Layak (%) [Cost]")
    latitude: Optional[float] = Field(default=None, description="Koordinat Lintang (Opsional, -90 s.d. 90)")
    longitude: Optional[float] = Field(default=None, description="Koordinat Bujur (Opsional, -180 s.d. 180)")
    extra_nilai: Optional[Dict[str, float]] = Field(default=None, description="Nilai kriteria tambahan (C7+)")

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
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    extra_nilai: Optional[Dict[str, float]] = None

class AlternatifResponse(AlternatifBase):
    id: Optional[int] = None

    class Config:
        from_attributes = True


# ---------------------------------------------------------------------------
# AHP SCHEMAS
# ---------------------------------------------------------------------------
class AhpMatrixRequest(BaseModel):
    matrix: List[List[float]] = Field(..., description="Matriks perbandingan berpasangan NxN")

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
        description="Bobot kriteria opsional (N elemen). Jika null, memakai bobot AHP aktif."
    )
    alternatives: Optional[List[AlternatifBase]] = Field(
        default=None,
        description="Daftar alternatif custom opsional. Jika null, menggunakan data alternatif aktif."
    )

class TopsisRankingItem(BaseModel):
    ranking: int
    wilayah: str
    kode: str
    c1: float = 0.0
    c2: float = 0.0
    c3: float = 0.0
    c4: float = 0.0
    c5: float = 0.0
    c6: float = 0.0
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    nilai_kriteria: Dict[str, float] = Field(default_factory=dict)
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
    criteria_info: List[Dict[str, Any]] = Field(default_factory=list)

class TopsisCalculationResult(BaseModel):
    rankings: List[TopsisRankingItem]
    summary: TopsisSummary
    steps: TopsisStepDetails
    computed_at: str
