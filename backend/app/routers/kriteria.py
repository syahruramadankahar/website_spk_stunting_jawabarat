from fastapi import APIRouter, HTTPException
from typing import List
from app.models.schemas import KriteriaResponse, KriteriaCreate, KriteriaUpdate
from app.core.state import app_state

router = APIRouter(prefix="/kriteria", tags=["Kriteria"])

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
    """Menambahkan kriteria penilaian baru ke Supabase dan menyesuaikan matriks AHP & TOPSIS."""
    try:
        return app_state.add_kriteria(payload.dict())
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Gagal menambahkan kriteria: {str(e)}")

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
    """Memperbarui informasi kriteria di Supabase dan menghitung ulang TOPSIS."""
    update_data = {k: v for k, v in payload.dict().items() if v is not None}
    try:
        updated = app_state.update_kriteria(kode.upper(), update_data)
        if not updated:
            raise HTTPException(status_code=404, detail=f"Kriteria {kode} tidak ditemukan.")
        return updated
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/{kode}")
def delete_kriteria(kode: str):
    """Menghapus kriteria dari Supabase dan menyinkronkan ulang AHP & TOPSIS."""
    try:
        success = app_state.delete_kriteria(kode.upper())
        if not success:
            raise HTTPException(status_code=404, detail=f"Kriteria dengan kode {kode} tidak ditemukan.")
        return {"message": f"Kriteria {kode.upper()} berhasil dihapus."}
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
