import sys
import traceback
from datetime import datetime
from typing import List, Dict, Any, Optional
from app.core.config import get_supabase_client
from app.services.ahp_service import hitung_ahp, DEFAULT_AHP_MATRIX
from app.services.topsis_service import DEFAULT_ALTERNATIF_DATA, hitung_topsis, tentukan_kategori
from app.models.schemas import TopsisRankingItem, TopsisSummary, TopsisCalculationResult

DEFAULT_KRITERIA_DATA: List[Dict[str, Any]] = [
    {
        "id": 1,
        "kode": "C1",
        "nama": "Prevalensi Stunting",
        "satuan": "%",
        "atribut": "benefit",
        "bobot_ahp": 0.355064,
        "urutan": 1,
        "deskripsi": "Persentase balita stunting (tinggi badan menurut umur < -2 SD). Semakin tinggi prevalensi, semakin mendesak intervensi (Benefit)."
    },
    {
        "id": 2,
        "kode": "C2",
        "nama": "ASI Eksklusif",
        "satuan": "%",
        "atribut": "cost",
        "bobot_ahp": 0.219744,
        "urutan": 2,
        "deskripsi": "Persentase bayi usia 0-5 bulan yang mendapat ASI eksklusif. Semakin rendah capaian, semakin rentan stunting (Cost)."
    },
    {
        "id": 3,
        "kode": "C3",
        "nama": "Imunisasi Dasar Lengkap",
        "satuan": "%",
        "atribut": "cost",
        "bobot_ahp": 0.121865,
        "urutan": 3,
        "deskripsi": "Persentase anak usia 12-23 bulan yang menerima imunisasi lengkap. Capaian rendah memperbesar risiko infeksi (Cost)."
    },
    {
        "id": 4,
        "kode": "C4",
        "nama": "TTD Ibu Hamil",
        "satuan": "%",
        "atribut": "cost",
        "bobot_ahp": 0.107976,
        "urutan": 4,
        "deskripsi": "Persentase ibu hamil yang mengonsumsi minimal 90 tablet tambah darah. Rendahnya konsumsi memicu anemia dan BBLR (Cost)."
    },
    {
        "id": 5,
        "kode": "C5",
        "nama": "Akses Sanitasi Layak",
        "satuan": "%",
        "atribut": "cost",
        "bobot_ahp": 0.107976,
        "urutan": 5,
        "deskripsi": "Persentase rumah tangga dengan akses fasilitas sanitasi layak/jamban sehat (Cost)."
    },
    {
        "id": 6,
        "kode": "C6",
        "nama": "Akses Air Minum Layak",
        "satuan": "%",
        "atribut": "cost",
        "bobot_ahp": 0.087375,
        "urutan": 6,
        "deskripsi": "Persentase rumah tangga dengan akses sumber air minum layak dan terlindung (Cost)."
    }
]


class AppState:
    """
    State & Repository Manager terintegrasi langsung dengan Supabase PostgreSQL.
    Saat Supabase terhubung, seluruh pembacaan & penyimpanan data bersifat stateless
    (langsung membaca/menulis tabel Supabase tanpa ketergantungan cache memori),
    sehingga aman dari cold-start Vercel Serverless Function dan reload halaman.
    """
    def __init__(self):
        self._kriteria: List[Dict[str, Any]] = [dict(k) for k in DEFAULT_KRITERIA_DATA]
        self._alternatif: List[Dict[str, Any]] = [dict(a) for a in DEFAULT_ALTERNATIF_DATA]
        self._ahp_matrix: List[List[float]] = [list(row) for row in DEFAULT_AHP_MATRIX]
        self._latest_topsis_result = None

    # =========================================================================
    # KRITERIA REPOSITORY
    # =========================================================================
    def get_kriteria_list(self) -> List[Dict[str, Any]]:
        sb = get_supabase_client()
        if sb:
            try:
                res = sb.table("kriteria").select("*").order("urutan").execute()
                return res.data or []
            except Exception as e:
                print(f"[ERROR SUPABASE] Gagal mengambil data 'kriteria': {e}", file=sys.stderr)
                traceback.print_exc()
                raise RuntimeError(f"Gagal mengambil data kriteria dari Supabase: {e}")
        return sorted(self._kriteria, key=lambda x: x.get("urutan", 999))

    def add_kriteria(self, item: Dict[str, Any]) -> Dict[str, Any]:
        sb = get_supabase_client()
        kode = str(item.get("kode", "")).strip().upper()
        atribut = str(item.get("atribut", "cost")).strip().lower()
        if atribut not in ("benefit", "cost"):
            atribut = "cost"

        existing = self.get_kriteria_list()
        for k in existing:
            if k["kode"].upper() == kode:
                raise ValueError(f"Kriteria dengan kode {kode} sudah ada.")

        max_urutan = max((k.get("urutan", 0) or 0 for k in existing), default=0)
        urutan = item.get("urutan") or (max_urutan + 1)

        payload = {
            "kode": kode,
            "nama": str(item.get("nama", "")).strip(),
            "satuan": str(item.get("satuan", "%") or "%").strip(),
            "atribut": atribut,
            "bobot_ahp": float(item.get("bobot_ahp") or 0.0),
            "urutan": int(urutan),
            "deskripsi": str(item.get("deskripsi") or "").strip(),
        }

        if sb:
            try:
                res = sb.table("kriteria").insert(payload).execute()
                if not res.data:
                    raise RuntimeError("Supabase tidak mengembalikan data kriteria baru.")
                saved_row = res.data[0]

                # Sinkronkan matriks_ahp agar kriteria baru memiliki nilai perbandingan 1.0
                all_codes = [k["kode"] for k in self.get_kriteria_list()]
                new_pairs = []
                for other_code in all_codes:
                    new_pairs.append({
                        "kriteria_row": kode,
                        "kriteria_col": other_code,
                        "nilai": 1.0,
                        "is_default": False
                    })
                    if other_code != kode:
                        new_pairs.append({
                            "kriteria_row": other_code,
                            "kriteria_col": kode,
                            "nilai": 1.0,
                            "is_default": False
                        })
                try:
                    sb.table("matriks_ahp").upsert(new_pairs, on_conflict="kriteria_row,kriteria_col").execute()
                except Exception as ex_m:
                    print(f"[SUPABASE WARNING] Gagal sync matriks_ahp untuk kriteria baru {kode}: {ex_m}", file=sys.stderr)

                # Hitung ulang AHP dari matriks aktif agar bobot total = 100%, lalu hitung ulang TOPSIS
                self._sync_ahp_weights_after_criteria_change()
                self.recalculate_and_persist_topsis()
                return saved_row
            except Exception as e:
                print(f"[ERROR SUPABASE] Gagal menambah kriteria '{kode}': {e}", file=sys.stderr)
                traceback.print_exc()
                raise RuntimeError(f"Gagal menambahkan kriteria ke Supabase: {e}")

        # In-Memory fallback (hanya jika Supabase tidak dikonfigurasi)
        item_copy = dict(payload)
        item_copy["id"] = len(self._kriteria) + 1
        self._kriteria.append(item_copy)
        # Perluas matriks in-memory menjadi (n+1)x(n+1)
        for row in self._ahp_matrix:
            row.append(1.0)
        self._ahp_matrix.append([1.0] * len(self._kriteria))
        self._latest_topsis_result = None
        return item_copy

    def update_kriteria(self, kode: str, data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        sb = get_supabase_client()
        raw_attr = data.get("atribut") or data.get("tipe") or data.get("jenis")
        if raw_attr is None:
            raise ValueError("Hanya kolom tipe atribut ('Benefit' atau 'Cost') yang dapat diperbarui.")

        normalized_attr = str(raw_attr).strip().lower()
        if normalized_attr not in ("benefit", "cost"):
            raise ValueError("Tipe atribut tidak valid. Hanya diperbolehkan bernilai 'Benefit' atau 'Cost'.")

        clean_data = {"atribut": normalized_attr}

        if sb:
            try:
                res = sb.table("kriteria").update(clean_data).eq("kode", kode.upper()).execute()
                if res.data and len(res.data) > 0:
                    self.recalculate_and_persist_topsis()
                    return res.data[0]
                return None
            except Exception as e:
                print(f"[ERROR SUPABASE] Gagal update kriteria '{kode}': {e}", file=sys.stderr)
                traceback.print_exc()
                raise RuntimeError(f"Gagal update kriteria ke Supabase: {e}")

        for k in self._kriteria:
            if k["kode"].upper() == kode.upper():
                k.update(clean_data)
                self._latest_topsis_result = None
                return k
        return None

    def delete_kriteria(self, kode: str) -> bool:
        sb = get_supabase_client()
        target_kode = kode.upper()

        existing = self.get_kriteria_list()
        if len(existing) <= 1:
            raise ValueError("Minimal harus terdapat 1 kriteria aktif dalam sistem SPK.")

        if sb:
            try:
                # Hapus dari tabel kriteria (matriks_ahp ikut terhapus karena ON DELETE CASCADE)
                res = sb.table("kriteria").delete().eq("kode", target_kode).execute()
                if not res.data:
                    return False

                self._sync_ahp_weights_after_criteria_change()
                self.recalculate_and_persist_topsis()
                return True
            except Exception as e:
                print(f"[ERROR SUPABASE] Gagal delete kriteria '{target_kode}': {e}", file=sys.stderr)
                traceback.print_exc()
                raise RuntimeError(f"Gagal menghapus kriteria dari Supabase: {e}")

        idx_del = next((i for i, k in enumerate(self._kriteria) if k["kode"].upper() == target_kode), None)
        if idx_del is None:
            return False
        self._kriteria.pop(idx_del)
        if idx_del < len(self._ahp_matrix):
            self._ahp_matrix.pop(idx_del)
            for row in self._ahp_matrix:
                if idx_del < len(row):
                    row.pop(idx_del)
        self._latest_topsis_result = None
        return True

    def reset_kriteria(self):
        sb = get_supabase_client()
        if sb:
            try:
                sb.table("kriteria").delete().neq("id", -1).execute()
                rows = [
                    {
                        "kode": k["kode"],
                        "nama": k["nama"],
                        "satuan": k["satuan"],
                        "atribut": k["atribut"],
                        "bobot_ahp": k["bobot_ahp"],
                        "urutan": k["urutan"],
                        "deskripsi": k["deskripsi"],
                    }
                    for k in DEFAULT_KRITERIA_DATA
                ]
                sb.table("kriteria").insert(rows).execute()
                self.reset_ahp_matrix()
                return self.get_kriteria_list()
            except Exception as e:
                print(f"[ERROR SUPABASE] Gagal reset kriteria di Supabase: {e}", file=sys.stderr)
                traceback.print_exc()
                raise RuntimeError(f"Gagal reset kriteria di Supabase: {e}")

        self._kriteria = [dict(k) for k in DEFAULT_KRITERIA_DATA]
        self._ahp_matrix = [list(row) for row in DEFAULT_AHP_MATRIX]
        self._latest_topsis_result = None
        return self._kriteria

    def _sync_ahp_weights_after_criteria_change(self):
        """Menghitung ulang bobot AHP dari matriks aktif di Supabase setelah kriteria ditambah/dihapus."""
        try:
            ahp_state = self.get_ahp_state()
            calc = ahp_state["calculation"]
            sb = get_supabase_client()
            if sb:
                for idx, kode in enumerate(ahp_state["kriteria"]):
                    sb.table("kriteria").update({"bobot_ahp": calc.weights[idx]}).eq("kode", kode).execute()
                self._upsert_ahp_settings(calc)
        except Exception as e:
            print(f"[AHP SYNC WARNING] Gagal menyinkronkan bobot pasca perubahan kriteria: {e}", file=sys.stderr)

    # =========================================================================
    # ALTERNATIF REPOSITORY
    # =========================================================================
    def get_alternatif_list(self) -> List[Dict[str, Any]]:
        sb = get_supabase_client()
        if sb:
            try:
                res = sb.table("alternatif").select("*").order("kode").execute()
                return res.data or []
            except Exception as e:
                print(f"\n[ERROR SUPABASE] Gagal query tabel 'alternatif':\n{e}\n", file=sys.stderr)
                traceback.print_exc()
                raise RuntimeError(f"Gagal membaca tabel 'alternatif' dari Supabase: {e}")
        return self._alternatif

    @staticmethod
    def _parse_optional_coord(val: Any) -> Optional[float]:
        if val is None or str(val).strip() == "":
            return None
        try:
            return float(val)
        except Exception:
            return None

    def add_alternatif(self, item: Dict[str, Any]) -> Dict[str, Any]:
        sb = get_supabase_client()
        payload = {
            "kode": str(item.get("kode", "")).strip().upper(),
            "wilayah": str(item.get("wilayah", "")).strip(),
            "c1": float(item.get("c1", 0.0) or 0.0),
            "c2": float(item.get("c2", 0.0) or 0.0),
            "c3": float(item.get("c3", 0.0) or 0.0),
            "c4": float(item.get("c4", 0.0) or 0.0),
            "c5": float(item.get("c5", 0.0) or 0.0),
            "c6": float(item.get("c6", 0.0) or 0.0),
        }
        lat_val = self._parse_optional_coord(item.get("latitude"))
        lng_val = self._parse_optional_coord(item.get("longitude"))
        extra_nilai = item.get("extra_nilai")

        if sb:
            try:
                insert_payload = dict(payload)
                if lat_val is not None:
                    insert_payload["latitude"] = lat_val
                if lng_val is not None:
                    insert_payload["longitude"] = lng_val
                if extra_nilai:
                    insert_payload["extra_nilai"] = extra_nilai
                try:
                    res = sb.table("alternatif").insert(insert_payload).execute()
                except Exception as col_err:
                    # Fallback jika kolom opsional (extra_nilai / latitude / longitude) belum ada di Supabase
                    err_str = str(col_err)
                    if any(col in err_str for col in ("extra_nilai", "latitude", "longitude")):
                        print(f"[SUPABASE WARNING] Kolom opsional belum tersedia di tabel alternatif ({err_str}); menyimpan kolom utama.", file=sys.stderr)
                        res = sb.table("alternatif").insert(payload).execute()
                    else:
                        raise

                if res.data and len(res.data) > 0:
                    saved_row = res.data[0]
                    self.recalculate_and_persist_topsis()
                    return saved_row
                raise RuntimeError("Supabase tidak mengembalikan data baris yang baru disisipkan.")
            except Exception as e:
                print(f"\n[FATAL ERROR SUPABASE INSERT] Gagal insert ke tabel 'alternatif':\n{e}\n", file=sys.stderr)
                traceback.print_exc()
                raise RuntimeError(f"Gagal menyimpan data ke Supabase: {e}")

        item_copy = dict(payload)
        item_copy["latitude"] = lat_val
        item_copy["longitude"] = lng_val
        if extra_nilai:
            item_copy["extra_nilai"] = extra_nilai
        item_copy["id"] = len(self._alternatif) + 1
        self._alternatif.append(item_copy)
        self._latest_topsis_result = None
        return item_copy

    def update_alternatif(self, kode: str, data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        sb = get_supabase_client()
        allowed_cols = ["wilayah", "c1", "c2", "c3", "c4", "c5", "c6", "latitude", "longitude", "extra_nilai"]
        clean_data = {}
        for k, v in data.items():
            if k in allowed_cols:
                if k in ("latitude", "longitude"):
                    clean_data[k] = self._parse_optional_coord(v)
                elif v is not None:
                    if k == "wilayah":
                        clean_data[k] = str(v).strip()
                    elif k == "extra_nilai":
                        clean_data[k] = v
                    else:
                        clean_data[k] = float(v)

        if sb:
            try:
                try:
                    res = sb.table("alternatif").update(clean_data).eq("kode", kode.upper()).execute()
                except Exception as col_err:
                    err_str = str(col_err)
                    if any(col in err_str for col in ("extra_nilai", "latitude", "longitude")):
                        fallback_data = {
                            k: v for k, v in clean_data.items()
                            if k not in ("extra_nilai", "latitude", "longitude")
                        }
                        res = sb.table("alternatif").update(fallback_data).eq("kode", kode.upper()).execute()
                    else:
                        raise

                if res.data and len(res.data) > 0:
                    self.recalculate_and_persist_topsis()
                    return res.data[0]
                raise RuntimeError(f"Alternatif dengan kode '{kode}' tidak ditemukan di Supabase.")
            except Exception as e:
                print(f"[ERROR SUPABASE] Gagal update alternatif '{kode}': {e}", file=sys.stderr)
                traceback.print_exc()
                raise RuntimeError(f"Gagal update data alternatif di Supabase: {e}")

        for a in self._alternatif:
            if a["kode"].upper() == kode.upper():
                a.update(clean_data)
                self._latest_topsis_result = None
                return a
        return None

    def delete_alternatif(self, kode: str) -> bool:
        sb = get_supabase_client()
        if sb:
            try:
                sb.table("alternatif").delete().eq("kode", kode.upper()).execute()
                self.recalculate_and_persist_topsis()
                return True
            except Exception as e:
                print(f"[ERROR SUPABASE] Gagal delete alternatif '{kode}': {e}", file=sys.stderr)
                traceback.print_exc()
                raise RuntimeError(f"Gagal menghapus data dari Supabase: {e}")

        initial_len = len(self._alternatif)
        self._alternatif = [a for a in self._alternatif if a["kode"].upper() != kode.upper()]
        self._latest_topsis_result = None
        return len(self._alternatif) < initial_len

    def reset_alternatif(self):
        sb = get_supabase_client()
        if sb:
            try:
                sb.table("alternatif").delete().neq("id", -1).execute()
                rows = [
                    {
                        "kode": a["kode"],
                        "wilayah": a["wilayah"],
                        "c1": a["c1"],
                        "c2": a["c2"],
                        "c3": a["c3"],
                        "c4": a["c4"],
                        "c5": a["c5"],
                        "c6": a["c6"]
                    }
                    for a in DEFAULT_ALTERNATIF_DATA
                ]
                sb.table("alternatif").insert(rows).execute()
                self.recalculate_and_persist_topsis()
                return self.get_alternatif_list()
            except Exception as e:
                print(f"[ERROR SUPABASE] Gagal reset alternatif di Supabase: {e}", file=sys.stderr)
                traceback.print_exc()
                raise RuntimeError(f"Gagal reset alternatif di Supabase: {e}")

        self._alternatif = [dict(a) for a in DEFAULT_ALTERNATIF_DATA]
        self._latest_topsis_result = None
        return self._alternatif

    def replace_all_alternatif(self, new_list: List[Dict[str, Any]]):
        sb = get_supabase_client()
        if sb:
            try:
                sb.table("alternatif").delete().neq("id", -1).execute()
                rows = []
                for item in new_list:
                    row = {
                        "kode": item["kode"],
                        "wilayah": item["wilayah"],
                        "c1": float(item.get("c1", 0.0) or 0.0),
                        "c2": float(item.get("c2", 0.0) or 0.0),
                        "c3": float(item.get("c3", 0.0) or 0.0),
                        "c4": float(item.get("c4", 0.0) or 0.0),
                        "c5": float(item.get("c5", 0.0) or 0.0),
                        "c6": float(item.get("c6", 0.0) or 0.0),
                        "latitude": self._parse_optional_coord(item.get("latitude")),
                        "longitude": self._parse_optional_coord(item.get("longitude")),
                    }
                    if item.get("extra_nilai"):
                        row["extra_nilai"] = item["extra_nilai"]
                    rows.append(row)

                try:
                    sb.table("alternatif").insert(rows).execute()
                except Exception as col_err:
                    err_str = str(col_err)
                    if any(col in err_str for col in ("extra_nilai", "latitude", "longitude")):
                        clean_rows = [
                            {k: v for k, v in r.items() if k not in ("extra_nilai", "latitude", "longitude")}
                            for r in rows
                        ]
                        sb.table("alternatif").insert(clean_rows).execute()
                    else:
                        raise

                self.recalculate_and_persist_topsis()
                return self.get_alternatif_list()
            except Exception as e:
                print(f"[ERROR SUPABASE] Gagal bulk insert alternatif di Supabase: {e}", file=sys.stderr)
                traceback.print_exc()
                raise RuntimeError(f"Gagal menyimpan data bulk ke Supabase: {e}")

        self._alternatif = new_list
        self._latest_topsis_result = None
        return self._alternatif

    # =========================================================================
    # AHP MATRIX & SETTINGS PERSISTENCE (SUPABASE)
    # =========================================================================
    def _upsert_ahp_settings(self, calc_res):
        """Menyimpan ringkasan matriks, lambda_max, CI, CR, status ke tabel ahp_settings (jika ada)."""
        sb = get_supabase_client()
        if not sb:
            return
        try:
            payload = {
                "id": 1,
                "matrix_json": calc_res.matrix,
                "weights_json": calc_res.weights_dict,
                "lambda_max": calc_res.lambda_max,
                "ci": calc_res.ci,
                "ri": calc_res.ri,
                "cr": calc_res.cr,
                "is_consistent": calc_res.is_consistent,
                "status_label": calc_res.status_label,
                "updated_at": datetime.utcnow().isoformat() + "Z"
            }
            sb.table("ahp_settings").upsert(payload, on_conflict="id").execute()
        except Exception as e:
            # Jika tabel ahp_settings belum dibuat user via SQL Editor, matriks_ahp & kriteria tetap tersimpan
            if "PGRST205" not in str(e) and "ahp_settings" not in str(e):
                print(f"[SUPABASE WARNING] Gagal simpan ke ahp_settings: {e}", file=sys.stderr)

    def get_ahp_state(self) -> Dict[str, Any]:
        """
        Membaca matriks perbandingan berpasangan terakhir dari Supabase (tabel matriks_ahp)
        yang selaras dengan daftar kriteria aktif (tabel kriteria).
        """
        kriteria_list = self.get_kriteria_list()
        codes = [k["kode"] for k in kriteria_list]
        n = len(codes)

        sb = get_supabase_client()
        matrix: List[List[float]] = []

        if sb and n > 0:
            try:
                res = sb.table("matriks_ahp").select("kriteria_row, kriteria_col, nilai").execute()
                pair_map = {}
                for row in (res.data or []):
                    pair_map[(str(row["kriteria_row"]).upper(), str(row["kriteria_col"]).upper())] = float(row["nilai"])

                for i, r_code in enumerate(codes):
                    mat_row = []
                    for j, c_code in enumerate(codes):
                        if (r_code.upper(), c_code.upper()) in pair_map:
                            mat_row.append(pair_map[(r_code.upper(), c_code.upper())])
                        elif i == j:
                            mat_row.append(1.0)
                        elif i < len(DEFAULT_AHP_MATRIX) and j < len(DEFAULT_AHP_MATRIX):
                            mat_row.append(DEFAULT_AHP_MATRIX[i][j])
                        else:
                            mat_row.append(1.0)
                    matrix.append(mat_row)
            except Exception as e:
                print(f"[ERROR SUPABASE] Gagal membaca 'matriks_ahp': {e}", file=sys.stderr)
                traceback.print_exc()
                raise RuntimeError(f"Gagal membaca matriks AHP dari Supabase: {e}")
        else:
            # In-memory fallback
            if len(self._ahp_matrix) == n:
                matrix = [list(r) for r in self._ahp_matrix]
            else:
                matrix = [
                    [
                        1.0 if i == j else (DEFAULT_AHP_MATRIX[i][j] if i < 6 and j < 6 else 1.0)
                        for j in range(n)
                    ]
                    for i in range(n)
                ]

        calc_res = hitung_ahp(matrix, kriteria_codes=codes)
        return {
            "kriteria": codes,
            "kriteria_info": [
                {
                    "kode": k["kode"],
                    "nama": k["nama"],
                    "atribut": k["atribut"],
                    "satuan": k.get("satuan", "%"),
                    "bobot_ahp": k.get("bobot_ahp", 0.0),
                }
                for k in kriteria_list
            ],
            "matrix": matrix,
            "calculation": calc_res
        }

    def save_ahp_calculation(self, matrix: List[List[float]], is_default: bool = False):
        """
        Menghitung bobot AHP, lalu menyimpan secara permanen ke Supabase:
          1. Seluruh sel matriks ke tabel matriks_ahp
          2. Bobot akhir (bobot_ahp) ke setiap baris tabel kriteria
          3. Metadata konsistensi ke tabel ahp_settings (jika ada)
          4. Menghitung ulang dan menyimpan hasil_topsis terbaru
        """
        kriteria_list = self.get_kriteria_list()
        codes = [k["kode"] for k in kriteria_list]
        n = len(codes)

        if len(matrix) != n or any(len(row) != n for row in matrix):
            raise ValueError(f"Ukuran matriks harus {n}x{n} sesuai jumlah kriteria aktif ({', '.join(codes)}).")

        res = hitung_ahp(matrix, kriteria_codes=codes)
        sb = get_supabase_client()

        if sb:
            try:
                # 1. Simpan matriks perbandingan ke tabel matriks_ahp
                sb.table("matriks_ahp").delete().neq("id", -1).execute()
                rows = []
                for i, r_code in enumerate(codes):
                    for j, c_code in enumerate(codes):
                        rows.append({
                            "kriteria_row": r_code,
                            "kriteria_col": c_code,
                            "nilai": float(matrix[i][j]),
                            "is_default": is_default
                        })
                sb.table("matriks_ahp").insert(rows).execute()

                # 2. Simpan bobot akhir ke setiap baris tabel kriteria
                for idx, kode in enumerate(codes):
                    sb.table("kriteria").update({"bobot_ahp": float(res.weights[idx])}).eq("kode", kode).execute()

                # 3. Simpan metadata lambda_max, CI, CR, status ke ahp_settings (jika tabel tersedia)
                self._upsert_ahp_settings(res)

                # 4. Sinkronkan ulang hasil_topsis dengan bobot terbaru
                self.recalculate_and_persist_topsis(weights=res.weights)
                return res
            except Exception as e:
                print(f"[ERROR SUPABASE] Gagal menyimpan hasil AHP ke Supabase: {e}", file=sys.stderr)
                traceback.print_exc()
                raise RuntimeError(f"Gagal menyimpan hasil AHP ke Supabase: {e}")

        # In-memory fallback
        self._ahp_matrix = [list(r) for r in matrix]
        for idx, kode in enumerate(codes):
            for k in self._kriteria:
                if k["kode"] == kode:
                    k["bobot_ahp"] = float(res.weights[idx])
        self._latest_topsis_result = None
        return res

    def reset_ahp_matrix(self):
        """Mengembalikan matriks AHP ke standar referensi Saaty (6x6) dan identitas 1.0 untuk kriteria tambahan."""
        kriteria_list = self.get_kriteria_list()
        n = len(kriteria_list)
        default_mat = [
            [
                1.0 if i == j else (DEFAULT_AHP_MATRIX[i][j] if i < 6 and j < 6 else 1.0)
                for j in range(n)
            ]
            for i in range(n)
        ]
        self.save_ahp_calculation(default_mat, is_default=True)
        return self.get_ahp_state()

    def get_ahp_matrix(self) -> List[List[float]]:
        return self.get_ahp_state()["matrix"]

    def set_ahp_matrix(self, matrix: List[List[float]]):
        self.save_ahp_calculation(matrix)
        return matrix

    # =========================================================================
    # TOPSIS PERSISTENCE (SUPABASE)
    # =========================================================================
    def recalculate_and_persist_topsis(
        self,
        weights: Optional[List[float]] = None,
        alternatives: Optional[List[Dict[str, Any]]] = None
    ) -> TopsisCalculationResult:
        """
        Menghitung ulang TOPSIS dari data real kriteria & alternatif terbaru di Supabase,
        lalu menyimpan hasilnya ke tabel hasil_topsis.
        """
        kriteria_list = self.get_kriteria_list()
        alt_list = alternatives if alternatives is not None else self.get_alternatif_list()

        if not alt_list:
            raise ValueError("Data alternatif di database kosong.")

        # Ambil bobot presisi dari matriks_ahp jika weights tidak disuplai eksplisit
        if weights is None:
            ahp_state = self.get_ahp_state()
            ahp_weights = ahp_state["calculation"].weights
            db_weights = [float(k.get("bobot_ahp") or 0.0) for k in kriteria_list]
            # Gunakan bobot presisi penuh dari matriks jika selaras dengan bobot_ahp di tabel kriteria
            if len(ahp_weights) == len(db_weights) and all(abs(a - b) < 1e-4 for a, b in zip(ahp_weights, db_weights)):
                weights = ahp_weights
            else:
                weights = db_weights

        result = hitung_topsis(alternatives=alt_list, weights=weights, criteria=kriteria_list)

        sb = get_supabase_client()
        if sb:
            try:
                # Mapping wilayah -> alternatif_id
                id_map = {
                    str(a["wilayah"]).strip().lower(): a.get("id")
                    for a in alt_list
                    if a.get("id") is not None
                }

                sb.table("hasil_topsis").delete().neq("id", -1).execute()
                rows = []
                for r in result.rankings:
                    rows.append({
                        "alternatif_id": id_map.get(r.wilayah.strip().lower()),
                        "wilayah": r.wilayah,
                        "d_pos": r.d_pos,
                        "d_neg": r.d_neg,
                        "vi": r.vi,
                        "kategori": r.kategori,
                        "ranking": r.ranking
                    })
                sb.table("hasil_topsis").insert(rows).execute()
                print(f"[SUPABASE SUCCESS] Menyimpan {len(rows)} baris pemeringkatan ke tabel 'hasil_topsis'.")
            except Exception as e_sb:
                print(f"[ERROR SUPABASE] Gagal persist ke 'hasil_topsis': {e_sb}", file=sys.stderr)
                traceback.print_exc()
                raise RuntimeError(f"Gagal menyimpan hasil TOPSIS ke Supabase: {e_sb}")
        else:
            self._latest_topsis_result = result

        return result

    def get_latest_topsis(self) -> TopsisCalculationResult:
        """
        Mengambil hasil TOPSIS terbaru langsung dari Supabase (stateless, anti-reset).
        Jika tabel hasil_topsis belum sinkron dengan alternatif terbaru, otomatis dihitung & disimpan ulang.
        """
        sb = get_supabase_client()
        if not sb:
            if not self._latest_topsis_result:
                self._latest_topsis_result = hitung_topsis(
                    alternatives=self._alternatif,
                    criteria=self.get_kriteria_list()
                )
            return self._latest_topsis_result

        try:
            kriteria_list = self.get_kriteria_list()
            alt_list = self.get_alternatif_list()
            if not alt_list:
                raise ValueError("Data alternatif di Supabase kosong.")

            res_topsis = sb.table("hasil_topsis").select("*").order("ranking").execute()
            stored_rows = res_topsis.data or []

            # Verifikasi kesesuaian wilayah antara hasil_topsis dan alternatif
            alt_by_wilayah = {str(a["wilayah"]).strip().lower(): a for a in alt_list}
            stored_wilayah_set = {str(r["wilayah"]).strip().lower() for r in stored_rows}

            if len(stored_rows) == len(alt_list) and stored_wilayah_set == set(alt_by_wilayah.keys()):
                # Hitung steps (matriks R, V, divisors, A+, A-) dari data real terkini
                computed_full = hitung_topsis(
                    alternatives=alt_list,
                    weights=self._resolve_active_weights(kriteria_list),
                    criteria=kriteria_list
                )

                # Gunakan nilai pemeringkatan tersimpan dari tabel hasil_topsis Supabase
                rankings: List[TopsisRankingItem] = []
                computed_at_str = str(stored_rows[0].get("computed_at") or computed_full.computed_at)
                # Format ISO timestamp ke string yang rapi
                if "T" in computed_at_str:
                    computed_at_str = computed_at_str.replace("T", " ").split(".")[0].split("+")[0]

                for row in stored_rows:
                    w_key = str(row["wilayah"]).strip().lower()
                    alt = alt_by_wilayah.get(w_key, {})
                    nilai_map = {}
                    for k in kriteria_list:
                        k_kode = k["kode"]
                        k_lower = k_kode.lower()
                        if k_lower in alt and alt[k_lower] is not None:
                            nilai_map[k_kode] = float(alt[k_lower])
                        elif isinstance(alt.get("extra_nilai"), dict):
                            nilai_map[k_kode] = float(alt["extra_nilai"].get(k_lower, 0.0) or 0.0)
                        else:
                            nilai_map[k_kode] = 0.0

                    rankings.append(TopsisRankingItem(
                        ranking=int(row["ranking"]),
                        wilayah=str(row["wilayah"]),
                        kode=str(alt.get("kode", "")),
                        c1=float(alt.get("c1", 0.0) or 0.0),
                        c2=float(alt.get("c2", 0.0) or 0.0),
                        c3=float(alt.get("c3", 0.0) or 0.0),
                        c4=float(alt.get("c4", 0.0) or 0.0),
                        c5=float(alt.get("c5", 0.0) or 0.0),
                        c6=float(alt.get("c6", 0.0) or 0.0),
                        latitude=self._parse_optional_coord(alt.get("latitude")),
                        longitude=self._parse_optional_coord(alt.get("longitude")),
                        nilai_kriteria=nilai_map,
                        d_pos=float(row["d_pos"]),
                        d_neg=float(row["d_neg"]),
                        vi=float(row["vi"]),
                        kategori=str(row["kategori"])
                    ))

                tot_kritis = sum(1 for r in rankings if "Kritis" in r.kategori)
                tot_sedang = sum(1 for r in rankings if "Sedang" in r.kategori)
                tot_terkendali = sum(1 for r in rankings if "Terkendali" in r.kategori)

                return TopsisCalculationResult(
                    rankings=rankings,
                    summary=TopsisSummary(
                        total_wilayah=len(rankings),
                        total_kritis=tot_kritis,
                        total_sedang=tot_sedang,
                        total_terkendali=tot_terkendali
                    ),
                    steps=computed_full.steps,
                    computed_at=computed_at_str
                )
            else:
                # Sinkronkan jika belum pernah dihitung atau tabel tidak selaras
                return self.recalculate_and_persist_topsis()
        except Exception as e:
            print(f"[ERROR SUPABASE] Gagal membaca 'hasil_topsis': {e}", file=sys.stderr)
            traceback.print_exc()
            raise RuntimeError(f"Gagal membaca hasil TOPSIS dari Supabase: {e}")

    def _resolve_active_weights(self, kriteria_list: List[Dict[str, Any]]) -> List[float]:
        """Menentukan bobot aktif dari matriks_ahp jika selaras dengan kriteria.bobot_ahp."""
        ahp_state = self.get_ahp_state()
        ahp_weights = ahp_state["calculation"].weights
        db_weights = [float(k.get("bobot_ahp") or 0.0) for k in kriteria_list]
        if len(ahp_weights) == len(db_weights) and all(abs(a - b) < 1e-4 for a, b in zip(ahp_weights, db_weights)):
            return ahp_weights
        return db_weights

    def set_latest_topsis(self, result):
        self._latest_topsis_result = result
        return self._latest_topsis_result


# Singleton repository interface
app_state = AppState()
