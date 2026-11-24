from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from typing import Optional
from app.models.schemas import (
    AhpMatrixRequest,
    AhpCalculationResult,
    TopsisCalculateRequest,
    TopsisCalculationResult
)
from app.services.export_service import generate_excel, generate_pdf
from app.core.state import app_state

router = APIRouter(prefix="/spk", tags=["SPK Komputasi & Analitik"])

# =============================================================================
# 1. ENDPOINT ANALYTIC HIERARCHY PROCESS (AHP)
# =============================================================================
@router.get("/ahp/default-matrix")
def get_default_ahp_matrix():
    """
    Mengambil matriks perbandingan berpasangan terakhir yang tersimpan di Supabase
    (tabel matriks_ahp + kriteria), atau standar riset jika belum diubah.
    """
    try:
        return app_state.get_ahp_state()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Gagal memuat matriks AHP: {str(e)}")

@router.post("/ahp/reset-default")
def reset_ahp_matrix():
    """Mengembalikan matriks AHP ke standar Saaty (6x6 / NxN) dan menyimpannya ke Supabase."""
    try:
        return app_state.reset_ahp_matrix()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Gagal mereset matriks AHP: {str(e)}")

@router.post("/ahp/calculate", response_model=AhpCalculationResult)
def calculate_ahp(payload: AhpMatrixRequest):
    """
    Menghitung bobot prioritas kriteria AHP dari matriks perbandingan berpasangan input user (NxN).
    Menyimpan matriks perbandingan ke matriks_ahp, bobot akhir ke tabel kriteria,
    metadata konsistensi ke ahp_settings, serta menyinkronkan ulang hasil_topsis di Supabase.
    """
    matrix = payload.matrix
    kriteria_list = app_state.get_kriteria_list()
    n = len(kriteria_list)

    if len(matrix) != n or any(len(row) != n for row in matrix):
        raise HTTPException(
            status_code=400,
            detail=f"Matriks perbandingan harus berukuran tepat {n}x{n} sesuai jumlah kriteria aktif ({n} kriteria)."
        )

    # Validasi diagonal harus 1.0
    for i in range(n):
        if abs(matrix[i][i] - 1.0) > 1e-4:
            raise HTTPException(
                status_code=400,
                detail=f"Elemen diagonal matriks pada baris {i+1}, kolom {i+1} harus bernilai 1.0."
            )

    try:
        res = app_state.save_ahp_calculation(matrix, is_default=False)
        return res
    except Exception as e:
        raise HTTPException(status_code=422, detail=f"Gagal memproses perhitungan AHP: {str(e)}")


# =============================================================================
# 2. ENDPOINT TOPSIS
# =============================================================================
@router.post("/topsis/calculate", response_model=TopsisCalculationResult)
def calculate_topsis(payload: Optional[TopsisCalculateRequest] = None):
    """
    Menjalankan algoritma TOPSIS dari data kriteria, bobot AHP, dan alternatif real terbaru di Supabase,
    serta menyimpan seluruh hasil pemeringkatan ke tabel hasil_topsis.
    """
    weights = None
    alternatives = None

    if payload:
        weights = payload.weights
        if payload.alternatives:
            alternatives = [a.dict() for a in payload.alternatives]

    try:
        return app_state.recalculate_and_persist_topsis(weights=weights, alternatives=alternatives)
    except Exception as e:
        raise HTTPException(status_code=422, detail=f"Gagal memproses perhitungan TOPSIS: {str(e)}")

@router.get("/topsis/results", response_model=TopsisCalculationResult)
def get_latest_topsis_results():
    """Mengambil hasil kalkulasi TOPSIS terbaru langsung dari Supabase."""
    try:
        return app_state.get_latest_topsis()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Gagal memuat hasil TOPSIS: {str(e)}")


# =============================================================================
# 3. ENDPOINT EKSPOR LAPORAN (EXCEL & PDF)
# =============================================================================
@router.get("/export/excel")
def export_to_excel():
    """Mengunduh laporan pemeringkatan lengkap dalam format Microsoft Excel (.xlsx)."""
    topsis_res = app_state.get_latest_topsis()
    excel_stream = generate_excel(topsis_res.rankings, topsis_res.summary)
    filename = "Laporan_SPK_Stunting_Jateng_AHP_TOPSIS.xlsx"

    return StreamingResponse(
        excel_stream,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )

@router.get("/export/pdf")
def export_to_pdf():
    """Mengunduh laporan resmi cetak dalam format PDF (Landscape A4)."""
    topsis_res = app_state.get_latest_topsis()
    try:
        pdf_stream = generate_pdf(topsis_res.rankings, topsis_res.summary)
        filename = "Laporan_SPK_Stunting_Jateng_AHP_TOPSIS.pdf"
        return StreamingResponse(
            pdf_stream,
            media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename={filename}"}
        )
    except RuntimeError as re:
        raise HTTPException(status_code=501, detail=str(re))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Gagal membuat dokumen PDF: {str(e)}")
