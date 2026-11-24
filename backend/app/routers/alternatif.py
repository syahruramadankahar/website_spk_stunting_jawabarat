import io
import pandas as pd
from typing import List, Optional
from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import StreamingResponse
from app.models.schemas import (
    AlternatifResponse,
    AlternatifCreate,
    AlternatifUpdate
)
from app.core.state import app_state
from app.services.export_service import generate_template_excel

router = APIRouter(prefix="/alternatif", tags=["Alternatif"])

@router.get("", response_model=List[AlternatifResponse])
def get_all_alternatif():
    """Mengambil seluruh data alternatif (35 Kabupaten/Kota Jawa Tengah)."""
    try:
        return app_state.get_alternatif_list()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/template-excel")
def download_template_alternatif():
    """
    Mengunduh file template Excel (.xlsx) resmi untuk import dataset alternatif.
    Memiliki 2 sheet: Data_Alternatif (berisi contoh format) dan Panduan_Pengisian.
    Harus dideklarasikan sebelum route dinamis /{kode} agar tidak tertimpa.
    """
    try:
        kriteria_list = app_state.get_kriteria_list()
        excel_stream = generate_template_excel(kriteria_list)
        filename = "Template_Import_Alternatif_Stunting.xlsx"
        headers = {
            "Content-Disposition": f'attachment; filename="{filename}"'
        }
        return StreamingResponse(
            excel_stream,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers=headers
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Gagal menyiapkan template Excel: {str(e)}")

@router.get("/{kode}", response_model=AlternatifResponse)
def get_alternatif_by_kode(kode: str):
    """Mengambil detail satu alternatif berdasarkan kode (misal A01)."""
    try:
        items = app_state.get_alternatif_list()
        for item in items:
            if item["kode"].upper() == kode.upper():
                return item
        raise HTTPException(status_code=404, detail=f"Alternatif dengan kode {kode} tidak ditemukan.")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("", response_model=AlternatifResponse, status_code=201)
def create_alternatif(payload: AlternatifCreate):
    """Menambahkan data alternatif baru."""
    try:
        # Cek apakah kode atau wilayah sudah ada
        items = app_state.get_alternatif_list()
        for item in items:
            if item["kode"].upper() == payload.kode.upper():
                raise HTTPException(status_code=400, detail=f"Kode alternatif {payload.kode} sudah terdaftar.")
            if item["wilayah"].lower() == payload.wilayah.lower():
                raise HTTPException(status_code=400, detail=f"Wilayah '{payload.wilayah}' sudah terdaftar.")

        created = app_state.add_alternatif(payload.dict())
        return created
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Gagal menambahkan alternatif: {str(e)}")

@router.put("/{kode}", response_model=AlternatifResponse)
def update_alternatif(kode: str, payload: AlternatifUpdate):
    """Memperbarui nilai indikator alternatif."""
    update_data = {k: v for k, v in payload.dict().items() if v is not None}
    try:
        updated = app_state.update_alternatif(kode.upper(), update_data)
        if not updated:
            raise HTTPException(status_code=404, detail=f"Alternatif dengan kode {kode} tidak ditemukan.")
        return updated
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/{kode}")
def delete_alternatif(kode: str):
    """Menghapus data alternatif."""
    try:
        success = app_state.delete_alternatif(kode.upper())
        if not success:
            raise HTTPException(status_code=404, detail=f"Alternatif dengan kode {kode} tidak ditemukan.")
        return {"message": f"Alternatif {kode} berhasil dihapus."}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/reset-default", response_model=List[AlternatifResponse])
def reset_alternatif_to_default():
    """Mengembalikan 35 Kabupaten/Kota ke data baseline riset 2021-2024."""
    try:
        return app_state.reset_alternatif()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

def clean_numeric_value(val) -> Optional[float]:
    """Mengonversi nilai ke float, mendukung angka desimal titik (25.03) maupun koma (25,03)."""
    if pd.isna(val):
        return None
    if isinstance(val, (int, float)):
        return float(val)
    val_str = str(val).strip().replace(" ", "").replace("%", "")
    if not val_str:
        return None
    # Tangani format desimal berbasis koma
    if "," in val_str and "." not in val_str:
        val_str = val_str.replace(",", ".")
    elif "," in val_str and "." in val_str:
        if val_str.rfind(",") > val_str.rfind("."):
            val_str = val_str.replace(".", "").replace(",", ".")
        else:
            val_str = val_str.replace(",", "")
    try:
        return float(val_str)
    except Exception:
        return None

def normalize_col_header(col_str: str) -> str:
    """Membersihkan string header kolom dari linebreak dan keterangan tipe."""
    s = str(col_str).lower().replace("\n", " ").replace("\r", " ")
    s = s.replace("(benefit)", "").replace("(cost)", "").replace("(%)", "").strip()
    return s

def extract_alternatif_dataframe(df_raw: pd.DataFrame) -> Optional[pd.DataFrame]:
    """
    Mengekstrak kolom Wilayah dan C1-C6 dari dataframe Excel.
    Mendukung format template baru (header nama lengkap + benefit/cost)
    maupun format lama (C1..C6) dan fallback posisi 7 kolom.
    """
    if df_raw.empty or df_raw.shape[1] < 2:
        return None

    raw_cols = [str(c).strip() for c in df_raw.columns]
    norm_cols = [normalize_col_header(c) for c in raw_cols]

    # Cari index kolom Wilayah
    idx_wilayah = None
    for i, c in enumerate(norm_cols):
        if any(w in c for w in ["wilayah", "kabupaten", "kota", "nama"]):
            idx_wilayah = i
            break

    # Cari kolom C1 s.d C6 berdasarkan kata kunci
    keywords_map = {
        "C1": ["c1", "stunting", "prevalensi"],
        "C2": ["c2", "asi", "eksklusif"],
        "C3": ["c3", "imunisasi", "lengkap"],
        "C4": ["c4", "ttd", "tablet", "darah", "bumil"],
        "C5": ["c5", "sanitasi", "jamban"],
        "C6": ["c6", "air", "minum"],
    }

    matched_cols = {}
    for crit, kw_list in keywords_map.items():
        for i, c in enumerate(norm_cols):
            if i != idx_wilayah and any(kw in c for kw in kw_list):
                matched_cols[crit] = i
                break

    df_clean = pd.DataFrame()

    # Skenario 1: Berhasil mencocokkan nama kolom (format baru atau format riset C1..C6)
    if idx_wilayah is not None and len(matched_cols) == 6:
        df_clean["Wilayah"] = df_raw.iloc[:, idx_wilayah]
        for crit in ["C1", "C2", "C3", "C4", "C5", "C6"]:
            df_clean[crit] = df_raw.iloc[:, matched_cols[crit]]
    # Skenario 2: Fallback posisi jika minimal ada 7 kolom (col 0 = Wilayah, col 1..6 = C1..C6)
    elif df_raw.shape[1] >= 7:
        df_clean = df_raw.iloc[:, :7].copy()
        df_clean.columns = ["Wilayah", "C1", "C2", "C3", "C4", "C5", "C6"]
    else:
        return None

    # Hapus baris jika baris pertama terulang teks header
    if len(df_clean) > 0 and str(df_clean["Wilayah"].iloc[0]).strip().lower() in [
        "wilayah", "kabupaten/kota", "kabupaten / kota", "nama wilayah"
    ]:
        df_clean = df_clean.drop(0).reset_index(drop=True)

    # Hapus row kosong pada Wilayah
    df_clean = df_clean.dropna(subset=["Wilayah"])
    df_clean = df_clean[df_clean["Wilayah"].astype(str).str.strip() != ""]

    # Parsing nilai numerik C1 s.d C6 (dukung titik maupun koma desimal)
    for col in ["C1", "C2", "C3", "C4", "C5", "C6"]:
        df_clean[col] = df_clean[col].apply(clean_numeric_value)

    # Hapus baris yang seluruh kriteria C1..C6 bernilai NaN
    df_clean = df_clean.dropna(subset=["C1", "C2", "C3", "C4", "C5", "C6"], how="all")

    return df_clean if len(df_clean) > 0 else None

@router.post("/import-excel")
async def import_excel_dataset(request: Request):
    """
    Mengimpor dataset alternatif dari file Excel (.xlsx).
    Mendukung format single-sheet ('Data_Alternatif') dan multi-sheet tahunan ('2021', '2022', dst.).
    Mendukung format header nama indikator lengkap maupun format kode kriteria singkat C1-C6.
    Otomatis mengabaikan sheet bertema panduan/petunjuk/readme.
    """
    content_type = request.headers.get("content-type", "")
    file_bytes = None

    if "multipart/form-data" in content_type:
        try:
            form = await request.form()
            uploaded_file = None
            for key in ["file", "dataset", "excel"]:
                if key in form:
                    uploaded_file = form[key]
                    break
            if not uploaded_file:
                for val in form.values():
                    if hasattr(val, "read"):
                        uploaded_file = val
                        break

            if uploaded_file and hasattr(uploaded_file, "read"):
                file_bytes = await uploaded_file.read()
            else:
                raise ValueError("Tidak ada file yang ditemukan dalam form-data.")
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Gagal membaca form multipart: {str(e)}")
    else:
        file_bytes = await request.body()

    if not file_bytes:
        raise HTTPException(status_code=400, detail="Data file Excel kosong.")

    if not file_bytes.startswith(b"PK\x03\x04") and not file_bytes.startswith(b"\xd0\xcf\x11\xe0"):
        raise HTTPException(status_code=400, detail="Format file tidak valid. Pastikan file berformat Excel (.xlsx / .xls).")

    try:
        excel_io = io.BytesIO(file_bytes)
        xls = pd.ExcelFile(excel_io)
        sheet_names = xls.sheet_names

        # Filter sheet: Otomatis abaikan sheet panduan/petunjuk pengisian
        valid_sheets = [
            s for s in sheet_names
            if not any(keyword in s.lower() for keyword in ["panduan", "petunjuk", "guide", "baca", "instruksi", "readme", "info"])
        ]

        if not valid_sheets:
            # Jika semua sheet terdeteksi kata kunci atau tidak ada, gunakan sheet pertama
            valid_sheets = [sheet_names[0]]

        df_list = []
        for sheet in valid_sheets:
            df_temp = pd.read_excel(excel_io, sheet_name=sheet)
            df_extracted = extract_alternatif_dataframe(df_temp)
            if df_extracted is not None and len(df_extracted) > 0:
                df_list.append(df_extracted)

        if not df_list:
            raise ValueError("Tidak ditemukan data wilayah dan angka kriteria C1–C6 yang valid di dalam file Excel.")

        if len(df_list) > 1:
            df_all = pd.concat(df_list, ignore_index=True)
            df_final = df_all.groupby('Wilayah', as_index=False).mean()
        else:
            df_final = df_list[0]

        new_alternatives = []
        for i, row in df_final.iterrows():
            wilayah_name = str(row['Wilayah']).strip()
            new_alternatives.append({
                "kode": f"A{i+1:02d}",
                "wilayah": wilayah_name,
                "c1": round(float(row.get('C1', 0.0) or 0.0), 4),
                "c2": round(float(row.get('C2', 0.0) or 0.0), 4),
                "c3": round(float(row.get('C3', 0.0) or 0.0), 4),
                "c4": round(float(row.get('C4', 0.0) or 0.0), 4),
                "c5": round(float(row.get('C5', 0.0) or 0.0), 4),
                "c6": round(float(row.get('C6', 0.0) or 0.0), 4),
            })

        app_state.replace_all_alternatif(new_alternatives)
        return {
            "message": f"Berhasil mengimpor {len(new_alternatives)} wilayah dari file Excel.",
            "total_wilayah": len(new_alternatives)
        }
    except Exception as e:
        raise HTTPException(status_code=422, detail=f"Gagal memproses file Excel: {str(e)}")
