import sys
from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import StreamingResponse
from typing import Optional, List
from app.models.schemas import (
    AhpMatrixRequest,
    AhpCalculationResult,
    TopsisCalculateRequest,
    TopsisCalculationResult
)
from app.services.ahp_service import hitung_ahp, DEFAULT_AHP_MATRIX, KRITERIA_CODES
from app.services.topsis_service import hitung_topsis
from app.services.export_service import generate_excel, generate_pdf
from app.core.state import app_state
from app.core.config import get_supabase_client

router = APIRouter(prefix="/spk", tags=["SPK Komputasi & Analitik"])

# =============================================================================
# 1. ENDPOINT ANALYTIC HIERARCHY PROCESS (AHP)
# =============================================================================
@router.get("/ahp/default-matrix")
def get_default_ahp_matrix():
    """Mengambil matriks perbandingan berpasangan default 6x6 sesuai standar riset."""
    current_matrix = app_state.get_ahp_matrix()
    res = hitung_ahp(current_matrix)
    return {
        "kriteria": KRITERIA_CODES,
        "matrix": current_matrix,
        "calculation": res
    }

@router.post("/ahp/calculate", response_model=AhpCalculationResult)
def calculate_ahp(payload: AhpMatrixRequest):
    """
    Menghitung bobot prioritas kriteria AHP dari matriks perbandingan berpasangan input user.
    Memvalidasi konsistensi (CR <= 0.1).
    """
    matrix = payload.matrix
    if len(matrix) != 6 or any(len(row) != 6 for row in matrix):
        raise HTTPException(
            status_code=400,
            detail="Matriks perbandingan harus berukuran tepat 6x6 untuk 6 kriteria C1-C6."
        )

    # Validasi diagonal harus 1.0
    for i in range(6):
        if abs(matrix[i][i] - 1.0) > 1e-4:
            raise HTTPException(
                status_code=400,
                detail=f"Elemen diagonal matriks pada baris {i+1}, kolom {i+1} harus bernilai 1.0."
            )

    try:
        res = hitung_ahp(matrix)
        # Simpan matriks ke state
        app_state.set_ahp_matrix(matrix)
        # Update bobot kriteria jika konsisten
        if res.is_consistent:
            for i, kode in enumerate(KRITERIA_CODES):
                try:
                    app_state.update_kriteria(kode, {"bobot_ahp": res.weights[i]})
                except Exception as ex:
                    print(f"[AHP WARNING] Gagal persist bobot kriteria {kode}: {ex}", file=sys.stderr)
        return res
    except Exception as e:
        raise HTTPException(status_code=422, detail=f"Gagal memproses perhitungan AHP: {str(e)}")


# =============================================================================
# 2. ENDPOINT TOPSIS
# =============================================================================
@router.post("/topsis/calculate", response_model=TopsisCalculationResult)
def calculate_topsis(payload: Optional[TopsisCalculateRequest] = None):
    """
    Menjalankan algoritma TOPSIS untuk pemeringkatan 35 Kabupaten/Kota Jawa Tengah.
    Menghitung Normalisasi R, Matriks Terbobot V, Solusi Ideal A+/A-, Jarak D+/D-,
    Nilai Preferensi Vi, dan Klasifikasi Kategori Intervensi.
    """
    weights = None
    alternatives = None

    if payload:
        weights = payload.weights
        if payload.alternatives:
            alternatives = [a.dict() for a in payload.alternatives]

    if not alternatives:
        alternatives = app_state.get_alternatif_list()

    if not weights:
        # Ambil bobot aktif dari AHP
        current_matrix = app_state.get_ahp_matrix()
        ahp_res = hitung_ahp(current_matrix)
        weights = ahp_res.weights

    try:
        result = hitung_topsis(alternatives=alternatives, weights=weights)
        app_state.set_latest_topsis(result)

        # Sinkronkan hasil perangkingan ke Supabase jika terhubung
        sb = get_supabase_client()
        if sb:
            try:
                sb.table("hasil_topsis").delete().neq("id", -1).execute()
                rows = []
                for r in result.rankings:
                    rows.append({
                        "wilayah": r.wilayah,
                        "d_pos": r.d_pos,
                        "d_neg": r.d_neg,
                        "vi": r.vi,
                        "kategori": r.kategori,
                        "ranking": r.ranking
                    })
                sb.table("hasil_topsis").insert(rows).execute()
                print(f"[SUPABASE SUCCESS] Menyimpan {len(rows)} baris ke tabel 'hasil_topsis'.")
            except Exception as e_sb:
                print(f"[SUPABASE WARNING] Gagal persist ke 'hasil_topsis': {e_sb}", file=sys.stderr)

        return result
    except Exception as e:
        raise HTTPException(status_code=422, detail=f"Gagal memproses perhitungan TOPSIS: {str(e)}")

@router.get("/topsis/results", response_model=TopsisCalculationResult)
def get_latest_topsis_results():
    """Mengambil hasil kalkulasi TOPSIS terbaru."""
    return app_state.get_latest_topsis()


# =============================================================================
# 3. ENDPOINT EKSPOR LAPORAN (EXCEL & PDF)
# =============================================================================
@router.get("/export/excel")
def export_to_excel():
    """
    Mengunduh laporan pemeringkatan lengkap dalam format Microsoft Excel (.xlsx).
    """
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
    """
    Mengunduh laporan resmi cetak dalam format PDF (Landscape A4).
    """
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
