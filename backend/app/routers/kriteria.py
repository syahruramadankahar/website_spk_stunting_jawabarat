from fastapi import APIRouter, HTTPException
from typing import List
from app.models.schemas import KriteriaResponse, KriteriaCreate, KriteriaUpdate
from app.core.state import app_state

router = APIRouter(prefix="/kriteria", tags=["Kriteria"])

LOCKED_STRUCTURE_MSG = (
    "Struktur kriteria standar terkunci. Penambahan atau penghapusan kriteria "
    "dinonaktifkan untuk menjaga konsistensi model SPK."
)

@router.get("", response_model=List[KriteriaResponse])
def get_all_kriteria():
    """Mengambil seluruh data kriteria aktif dari Supabase."""
    try:
        return app_state.get_kriteria_list()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/reset-default", response_model=List[KriteriaResponse])
def reset_kriteria_to_default():
    """Mengembalikan kriteria & matriks AHP ke pengaturan awal ACC Dosen (6 kriteria)."""
    try:
        return app_state.reset_kriteria()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("", response_model=KriteriaResponse, status_code=201)
def create_kriteria(payload: KriteriaCreate):
    """Endpoint dinonaktifkan: struktur 6 kriteria standar dikunci."""
    raise HTTPException(status_code=403, detail=LOCKED_STRUCTURE_MSG)

@router.get("/{kode}", response_model=KriteriaResponse)
def get_kriteria_by_kode(kode: str):
    """Mengambil detail kriteria berdasarkan kode (misal C1)."""
    try:
        items = app_state.get_kriteria_list()
        for item in items:
            if item["kode"].upper() == kode.upper():
                return item
        raise HTTPException(status_code=404, detail=f"Kriteria dengan kode {kode} tidak ditemukan.")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.put("/{kode}", response_model=KriteriaResponse)
def update_kriteria(kode: str, payload: KriteriaUpdate):
    """
    Memperbarui HANYA tipe atribut ('Benefit' atau 'Cost') kriteria di Supabase
    dan menghitung ulang TOPSIS. Perubahan pada kode, nama, atau bobot diabaikan.
    """
    raw_attr = payload.atribut if payload.atribut is not None else (
        payload.tipe if payload.tipe is not None else payload.jenis
    )
    if raw_attr is None or str(raw_attr).strip().lower() not in ("benefit", "cost"):
        raise HTTPException(
            status_code=422,
            detail="Tipe atribut wajib bernilai 'Benefit' atau 'Cost'."
        )

    normalized_attr = str(raw_attr).strip().lower()
    try:
        updated = app_state.update_kriteria(kode.upper(), {"atribut": normalized_attr})
        if not updated:
            raise HTTPException(status_code=404, detail=f"Kriteria {kode} tidak ditemukan.")
        return updated
    except ValueError as ve:
        raise HTTPException(status_code=422, detail=str(ve))
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/{kode}")
def delete_kriteria(kode: str):
    """Endpoint dinonaktifkan: struktur 6 kriteria standar dikunci."""
    raise HTTPException(status_code=403, detail=LOCKED_STRUCTURE_MSG)
