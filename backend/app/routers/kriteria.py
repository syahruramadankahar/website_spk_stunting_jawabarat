from fastapi import APIRouter, HTTPException
from typing import List
from app.models.schemas import KriteriaResponse, KriteriaUpdate
from app.core.state import app_state

router = APIRouter(prefix="/kriteria", tags=["Kriteria"])

@router.get("", response_model=List[KriteriaResponse])
def get_all_kriteria():
    """Mengambil seluruh data kriteria (C1-C6)."""
    try:
        return app_state.get_kriteria_list()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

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
    """Memperbarui informasi kriteria."""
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

@router.post("/reset-default", response_model=List[KriteriaResponse])
def reset_kriteria_to_default():
    """Mengembalikan kriteria ke pengaturan awal ACC Dosen."""
    try:
        return app_state.reset_kriteria()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
