import io
import openpyxl
from typing import List, Dict, Any, Optional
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
    raw_dict = payload.dict(exclude_unset=True)
    update_data = {
        k: v for k, v in raw_dict.items()
        if k in ("latitude", "longitude") or v is not None
    }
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
    if val is None:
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

def normalize_col_header(col_str: Any) -> str:
    """Membersihkan string header kolom dari linebreak dan keterangan tipe."""
    s = str(col_str or "").lower().replace("\n", " ").replace("\r", " ")
    s = s.replace("(benefit)", "").replace("(cost)", "").replace("(%)", "").strip()
    return s

def extract_rows_from_sheet(sheet) -> List[Dict[str, Any]]:
    """
    Mengekstrak baris data Wilayah dan C1-C6 dari worksheet openpyxl.
    Mendukung format template baru (header nama lengkap + benefit/cost)
    maupun format lama (C1..C6) dan fallback posisi 7 kolom.
    """
    rows = list(sheet.iter_rows(values_only=True))
    if not rows or len(rows) < 2:
        return []

    # Baris pertama diasumsikan sebagai header
    raw_headers = [str(c or "").strip() for c in rows[0]]
    norm_headers = [normalize_col_header(c) for c in raw_headers]

    idx_wilayah = None
    for i, c in enumerate(norm_headers):
        if any(w in c for w in ["wilayah", "kabupaten", "kota", "nama"]):
            idx_wilayah = i
            break

    keywords_map = {
        "c1": ["c1", "stunting", "prevalensi"],
        "c2": ["c2", "asi", "eksklusif"],
        "c3": ["c3", "imunisasi", "lengkap"],
        "c4": ["c4", "ttd", "tablet", "darah", "bumil"],
        "c5": ["c5", "sanitasi", "jamban"],
        "c6": ["c6", "air", "minum"],
    }

    matched_cols = {}
    for crit, kw_list in keywords_map.items():
        for i, c in enumerate(norm_headers):
            if i != idx_wilayah and any(kw in c for kw in kw_list):
                matched_cols[crit] = i
                break

    use_keyword_matching = (idx_wilayah is not None and len(matched_cols) == 6)
    if not use_keyword_matching:
        if len(raw_headers) < 7:
            return []
        idx_wilayah = 0
        matched_cols = {f"c{k}": k for k in range(1, 7)}

    # Deteksi kolom opsional Latitude & Longitude (tidak wajib ada di file Excel lama)
    used_indices = {idx_wilayah, *matched_cols.values()}
    idx_lat = None
    idx_lng = None
    for i, c in enumerate(norm_headers):
        if i in used_indices:
            continue
        clean_c = c.replace("(opsional)", "").strip()
        if idx_lat is None and any(kw in clean_c for kw in ["latitude", "lintang", "lat"]):
            idx_lat = i
        elif idx_lng is None and any(kw in clean_c for kw in ["longitude", "bujur", "long", "lng", "lon"]):
            idx_lng = i

    if not use_keyword_matching and len(raw_headers) >= 9:
        if idx_lat is None:
            idx_lat = 7
        if idx_lng is None:
            idx_lng = 8

    extracted_rows = []
    for r in rows[1:]:
        if not r or len(r) <= idx_wilayah:
            continue
        wilayah_val = r[idx_wilayah]
        if wilayah_val is None or str(wilayah_val).strip() == "":
            continue
        w_str = str(wilayah_val).strip()
        if w_str.lower() in ["wilayah", "kabupaten/kota", "kabupaten / kota", "nama wilayah"]:
            continue

        c_vals = {}
        has_any_num = False
        for crit in ["c1", "c2", "c3", "c4", "c5", "c6"]:
            c_idx = matched_cols[crit]
            val = r[c_idx] if c_idx < len(r) else None
            num = clean_numeric_value(val)
            c_vals[crit] = num
            if num is not None:
                has_any_num = True

        lat_val = clean_numeric_value(r[idx_lat]) if idx_lat is not None and idx_lat < len(r) else None
        lng_val = clean_numeric_value(r[idx_lng]) if idx_lng is not None and idx_lng < len(r) else None
        if lat_val is not None and not (-90.0 <= lat_val <= 90.0):
            lat_val = None
        if lng_val is not None and not (-180.0 <= lng_val <= 180.0):
            lng_val = None

        if has_any_num:
            extracted_rows.append({
                "wilayah": w_str,
                "latitude": lat_val,
                "longitude": lng_val,
                **c_vals
            })

    return extracted_rows

@router.post("/import-excel")
async def import_excel_dataset(request: Request):
    """
    Mengimpor dataset alternatif dari file Excel (.xlsx).
    Mendukung format single-sheet ('Data_Alternatif') dan multi-sheet tahunan ('2021', '2022', dst.).
    Mendukung format header nama indikator lengkap maupun format kode kriteria singkat C1-C6.
    Otomatis mengabaikan sheet bertema panduan/petunjuk/readme.
    Menggunakan openpyxl murni tanpa dependensi pandas.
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
        wb = openpyxl.load_workbook(excel_io, data_only=True)
        sheet_names = wb.sheetnames

        # Filter sheet: Otomatis abaikan sheet panduan/petunjuk pengisian
        valid_sheets = [
            s for s in sheet_names
            if not any(keyword in s.lower() for keyword in ["panduan", "petunjuk", "guide", "baca", "instruksi", "readme", "info"])
        ]

        if not valid_sheets:
            # Jika semua sheet terdeteksi kata kunci atau tidak ada, gunakan sheet pertama
            valid_sheets = [sheet_names[0]]

        all_rows = []
        for sheet_name in valid_sheets:
            sheet = wb[sheet_name]
            extracted = extract_rows_from_sheet(sheet)
            if extracted:
                all_rows.extend(extracted)

        if not all_rows:
            raise ValueError("Tidak ditemukan data wilayah dan angka kriteria C1–C6 yang valid di dalam file Excel.")

        # Kelompokkan per wilayah dan hitung rata-rata jika terdapat multi-sheet tahunan
        wilayah_dict = {}
        for row in all_rows:
            w = row["wilayah"]
            if w not in wilayah_dict:
                wilayah_dict[w] = {
                    "count": {c: 0 for c in ["c1", "c2", "c3", "c4", "c5", "c6"]},
                    "sum": {c: 0.0 for c in ["c1", "c2", "c3", "c4", "c5", "c6"]},
                    "latitude": None,
                    "longitude": None,
                }
            for c in ["c1", "c2", "c3", "c4", "c5", "c6"]:
                val = row.get(c)
                if val is not None:
                    wilayah_dict[w]["sum"][c] += val
                    wilayah_dict[w]["count"][c] += 1
            if wilayah_dict[w]["latitude"] is None and row.get("latitude") is not None:
                wilayah_dict[w]["latitude"] = row.get("latitude")
            if wilayah_dict[w]["longitude"] is None and row.get("longitude") is not None:
                wilayah_dict[w]["longitude"] = row.get("longitude")

        new_alternatives = []
        for i, (w_name, stats) in enumerate(wilayah_dict.items()):
            new_alt = {
                "kode": f"A{i+1:02d}",
                "wilayah": w_name,
                "latitude": stats["latitude"],
                "longitude": stats["longitude"],
            }
            for c in ["c1", "c2", "c3", "c4", "c5", "c6"]:
                cnt = stats["count"][c]
                avg = stats["sum"][c] / cnt if cnt > 0 else 0.0
                new_alt[c] = round(float(avg), 4)
            new_alternatives.append(new_alt)

        app_state.replace_all_alternatif(new_alternatives)
        return {
            "message": f"Berhasil mengimpor {len(new_alternatives)} wilayah dari file Excel.",
            "total_wilayah": len(new_alternatives)
        }
    except Exception as e:
        raise HTTPException(status_code=422, detail=f"Gagal memproses file Excel: {str(e)}")
