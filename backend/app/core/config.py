import os
import sys
from pathlib import Path
from typing import List, Optional, Tuple

try:
    from dotenv import load_dotenv
    # Cari .env secara eksplisit di root folder backend
    env_path = Path(__file__).resolve().parent.parent.parent / ".env"
    if env_path.exists():
        load_dotenv(dotenv_path=env_path, override=True)
    else:
        load_dotenv()
except ImportError:
    pass

class Settings:
    PROJECT_NAME: str = "SPK Pemetaan Titik Buta Intervensi Stunting Jawa Tengah"
    API_V1_PREFIX: str = "/api"
    APP_ENV: str = os.getenv("APP_ENV", "development").strip()
    PORT: int = int(os.getenv("PORT", "8000").strip())

    # Bersihkan whitespace di awal/akhir baris
    SUPABASE_URL: str = os.getenv("SUPABASE_URL", "").strip().strip('"').strip("'")
    SUPABASE_KEY: str = os.getenv("SUPABASE_KEY", "").strip().strip('"').strip("'")

    # CORS settings - Mengizinkan semua origin untuk akses jaringan lokal (LAN) & multi-device
    CORS_ORIGINS: List[str] = ["*"]

settings = Settings()

_supabase_client = None
_supabase_status: Optional[Tuple[bool, str]] = None

def get_supabase_client():
    """
    Mengembalikan client Supabase singleton jika konfigurasi URL dan KEY tersedia.
    """
    global _supabase_client
    if _supabase_client is not None:
        return _supabase_client

    if not settings.SUPABASE_URL or not settings.SUPABASE_KEY:
        return None
    if "your-project" in settings.SUPABASE_URL:
        return None

    try:
        from supabase import create_client, Client
        _supabase_client = create_client(settings.SUPABASE_URL, settings.SUPABASE_KEY)
        return _supabase_client
    except Exception as e:
        print(f"\n[SUPABASE ERROR] Gagal inisialisasi supabase client library: {e}", file=sys.stderr)
        return None

def check_supabase_connection(force_refresh: bool = False) -> Tuple[bool, str]:
    """
    Menguji koneksi nyata ke Supabase dengan membaca 1 baris dari tabel 'alternatif'.
    Mengembalikan (is_connected: bool, message: str).
    """
    global _supabase_status
    if _supabase_status is not None and not force_refresh:
        return _supabase_status

    sb = get_supabase_client()
    if sb is None:
        _supabase_status = (False, "Kredensial SUPABASE_URL / SUPABASE_KEY belum terisi di backend/.env")
        return _supabase_status

    try:
        # Uji query tabel 'alternatif'
        res = sb.table("alternatif").select("id, kode, wilayah").limit(1).execute()
        _supabase_status = (True, f"Terhubung ke {settings.SUPABASE_URL} (Tabel alternatif terakses)")
        return _supabase_status
    except Exception as e:
        err_msg = str(e)
        print(f"\n[SUPABASE CONNECTION ERROR] Gagal query tabel 'alternatif':\n{err_msg}\n", file=sys.stderr)
        _supabase_status = (False, err_msg)
        return _supabase_status
