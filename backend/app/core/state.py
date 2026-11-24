import sys
import traceback
from typing import List, Dict, Any, Optional
from app.core.config import get_supabase_client, check_supabase_connection
from app.services.ahp_service import hitung_ahp, DEFAULT_AHP_MATRIX
from app.services.topsis_service import DEFAULT_ALTERNATIF_DATA, hitung_topsis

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
    State manager dengan integrasi langsung ke Supabase PostgreSQL.
    Jika Supabase dikonfigurasi, seluruh operasi CRUD dijalankan ke tabel Supabase.
    Jika terjadi error Supabase, pesan error TIDAK disembunyikan melainkan ditampilkan
    lengkap di terminal dan dilemparkan ke handler API.
    """
    def __init__(self):
        self._kriteria: List[Dict[str, Any]] = [dict(k) for k in DEFAULT_KRITERIA_DATA]
        self._alternatif: List[Dict[str, Any]] = [dict(a) for a in DEFAULT_ALTERNATIF_DATA]
        self._ahp_matrix: List[List[float]] = [list(row) for row in DEFAULT_AHP_MATRIX]
        self._latest_topsis_result = None

    # --- KRITERIA REPOSITORY ---
    def get_kriteria_list(self) -> List[Dict[str, Any]]:
        sb = get_supabase_client()
        if sb:
            try:
                res = sb.table("kriteria").select("*").order("urutan").execute()
                if res.data and len(res.data) > 0:
                    return res.data
            except Exception as e:
                print(f"[ERROR SUPABASE] Gagal mengambil data 'kriteria': {e}", file=sys.stderr)
                traceback.print_exc()
                raise RuntimeError(f"Gagal mengambil data kriteria dari Supabase: {e}")
        return self._kriteria

    def update_kriteria(self, kode: str, data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        sb = get_supabase_client()
        allowed_cols = ["nama", "satuan", "atribut", "bobot_ahp", "urutan", "deskripsi"]
        clean_data = {k: v for k, v in data.items() if k in allowed_cols and v is not None}

        if sb:
            try:
                res = sb.table("kriteria").update(clean_data).eq("kode", kode).execute()
                if res.data and len(res.data) > 0:
                    return res.data[0]
                raise RuntimeError(f"Kriteria dengan kode {kode} tidak ditemukan di Supabase.")
            except Exception as e:
                print(f"[ERROR SUPABASE] Gagal update kriteria '{kode}': {e}", file=sys.stderr)
                traceback.print_exc()
                raise RuntimeError(f"Gagal update kriteria ke Supabase: {e}")

        for k in self._kriteria:
            if k["kode"] == kode:
                k.update(clean_data)
                return k
        return None

    def reset_kriteria(self):
        sb = get_supabase_client()
        if sb:
            try:
                # Update bobot default ke Supabase
                for k in DEFAULT_KRITERIA_DATA:
                    sb.table("kriteria").update({
                        "bobot_ahp": k["bobot_ahp"],
                        "atribut": k["atribut"],
                        "nama": k["nama"]
                    }).eq("kode", k["kode"]).execute()
                return self.get_kriteria_list()
            except Exception as e:
                print(f"[ERROR SUPABASE] Gagal reset kriteria di Supabase: {e}", file=sys.stderr)
                traceback.print_exc()
                raise RuntimeError(f"Gagal reset kriteria di Supabase: {e}")

        self._kriteria = [dict(k) for k in DEFAULT_KRITERIA_DATA]
        return self._kriteria

    # --- ALTERNATIF REPOSITORY (35 KAB/KOTA) ---
    def get_alternatif_list(self) -> List[Dict[str, Any]]:
        sb = get_supabase_client()
        if sb:
            try:
                res = sb.table("alternatif").select("*").order("kode").execute()
                if res.data and len(res.data) > 0:
                    return res.data
                else:
                    print("[SUPABASE INFO] Tabel alternatif di Supabase masih kosong.", file=sys.stderr)
            except Exception as e:
                print(f"\n[ERROR SUPABASE] Gagal query tabel 'alternatif':\n{e}\n", file=sys.stderr)
                traceback.print_exc()
                raise RuntimeError(f"Gagal membaca tabel 'alternatif' dari Supabase: {e}")

        return self._alternatif

    def add_alternatif(self, item: Dict[str, Any]) -> Dict[str, Any]:
        """
        Menambahkan entitas alternatif ke Supabase.
        Kolom yang dikirim: kode, wilayah, c1, c2, c3, c4, c5, c6.
        """
        sb = get_supabase_client()

        # Format kolom sesuai skema tabel public.alternatif
        payload = {
            "kode": str(item.get("kode", "")).strip().upper(),
            "wilayah": str(item.get("wilayah", "")).strip(),
            "c1": float(item.get("c1", 0.0)),
            "c2": float(item.get("c2", 0.0)),
            "c3": float(item.get("c3", 0.0)),
            "c4": float(item.get("c4", 0.0)),
            "c5": float(item.get("c5", 0.0)),
            "c6": float(item.get("c6", 0.0)),
        }

        if sb:
            try:
                print(f"[SUPABASE INSERT] Menyimpan data alternatif baru ke Supabase: {payload}")
                res = sb.table("alternatif").insert(payload).execute()
                if res.data and len(res.data) > 0:
                    saved_row = res.data[0]
                    print(f"[SUPABASE SUCCESS] Data berhasil tersimpan di Supabase dengan ID: {saved_row.get('id')}")
                    # Invalidate cache TOPSIS agar perhitungan otomatis mencakup data baru
                    self._latest_topsis_result = None
                    return saved_row
                else:
                    raise RuntimeError("Supabase tidak mengembalikan data baris yang baru disisipkan.")
            except Exception as e:
                print(f"\n[FATAL ERROR SUPABASE INSERT] Gagal insert ke tabel 'alternatif':\n{e}\n", file=sys.stderr)
                traceback.print_exc()
                # JANGAN diam-diam fallback, lemparkan error agar user tahu penyebabnya!
                raise RuntimeError(f"Gagal menyimpan data ke Supabase: {e}")

        # In-Memory Mode (Hanya jika Supabase tidak dikonfigurasi)
        print("[IN-MEMORY INSERT] Menambahkan alternatif ke in-memory store.")
        item_copy = dict(payload)
        item_copy["id"] = len(self._alternatif) + 1
        self._alternatif.append(item_copy)
        self._latest_topsis_result = None
        return item_copy

    def update_alternatif(self, kode: str, data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        sb = get_supabase_client()
        allowed_cols = ["wilayah", "c1", "c2", "c3", "c4", "c5", "c6"]
        clean_data = {}
        for k, v in data.items():
            if k in allowed_cols and v is not None:
                if k == "wilayah":
                    clean_data[k] = str(v).strip()
                else:
                    clean_data[k] = float(v)

        if sb:
            try:
                print(f"[SUPABASE UPDATE] Memperbarui alternatif '{kode}': {clean_data}")
                res = sb.table("alternatif").update(clean_data).eq("kode", kode.upper()).execute()
                if res.data and len(res.data) > 0:
                    self._latest_topsis_result = None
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
                print(f"[SUPABASE DELETE] Menghapus alternatif dengan kode '{kode}' dari Supabase.")
                res = sb.table("alternatif").delete().eq("kode", kode.upper()).execute()
                self._latest_topsis_result = None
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
                print("[SUPABASE RESET] Mengembalikan tabel alternatif ke 35 kabupaten/kota baseline.")
                # Hapus data lama dan masukkan kembali 35 baseline
                sb.table("alternatif").delete().neq("id", -1).execute()
                rows = []
                for a in DEFAULT_ALTERNATIF_DATA:
                    rows.append({
                        "kode": a["kode"],
                        "wilayah": a["wilayah"],
                        "c1": a["c1"],
                        "c2": a["c2"],
                        "c3": a["c3"],
                        "c4": a["c4"],
                        "c5": a["c5"],
                        "c6": a["c6"]
                    })
                sb.table("alternatif").insert(rows).execute()
                self._latest_topsis_result = None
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
                print(f"[SUPABASE BULK] Mengganti seluruh data alternatif dengan {len(new_list)} baris baru.")
                sb.table("alternatif").delete().neq("id", -1).execute()
                rows = []
                for item in new_list:
                    rows.append({
                        "kode": item["kode"],
                        "wilayah": item["wilayah"],
                        "c1": float(item["c1"]),
                        "c2": float(item["c2"]),
                        "c3": float(item["c3"]),
                        "c4": float(item["c4"]),
                        "c5": float(item["c5"]),
                        "c6": float(item["c6"])
                    })
                sb.table("alternatif").insert(rows).execute()
                self._latest_topsis_result = None
                return self.get_alternatif_list()
            except Exception as e:
                print(f"[ERROR SUPABASE] Gagal bulk insert alternatif di Supabase: {e}", file=sys.stderr)
                traceback.print_exc()
                raise RuntimeError(f"Gagal menyimpan data bulk ke Supabase: {e}")

        self._alternatif = new_list
        self._latest_topsis_result = None
        return self._alternatif

    # --- AHP MATRIX ---
    def get_ahp_matrix(self) -> List[List[float]]:
        return self._ahp_matrix

    def set_ahp_matrix(self, matrix: List[List[float]]):
        self._ahp_matrix = matrix
        return self._ahp_matrix

    # --- TOPSIS LATEST RESULT ---
    def get_latest_topsis(self):
        if not self._latest_topsis_result:
            try:
                alternatives = self.get_alternatif_list()
            except Exception:
                alternatives = self._alternatif
            self._latest_topsis_result = hitung_topsis(alternatives=alternatives)
        return self._latest_topsis_result

    def set_latest_topsis(self, result):
        self._latest_topsis_result = result
        return self._latest_topsis_result

# Singleton instance
app_state = AppState()
