from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings, check_supabase_connection
from app.routers import kriteria, alternatif, spk

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Banner Startup Log
    print("\n" + "="*70)
    print(f"🚀 {settings.PROJECT_NAME}")
    print("="*70)
    
    is_connected, msg = check_supabase_connection()
    if is_connected:
        print("✅ [MODE: SUPABASE CONNECTED]")
        print(f"   Target URL : {settings.SUPABASE_URL}")
        print(f"   Koneksi    : {msg}")
    else:
        print("⚠️ [MODE: IN-MEMORY FALLBACK]")
        print(f"   Status     : Tidak dapat terhubung ke Supabase")
        print(f"   Penyebab   : {msg}")
        print("   Catatan    : Data akan disimpan sementara di memori server.")
    print("="*70 + "\n")
    
    yield

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="REST API Sistem Pendukung Keputusan Pemetaan Titik Buta Intervensi Stunting Jawa Tengah berbasis Metode Hibrida AHP & TOPSIS.",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan
)

# Konfigurasi Cross-Origin Resource Sharing (CORS) - Izinkan akses lokal, LAN IP (HP/Tablet), dan remote domain
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Registrasi Router API
app.include_router(kriteria.router, prefix=settings.API_V1_PREFIX)
app.include_router(alternatif.router, prefix=settings.API_V1_PREFIX)
app.include_router(spk.router, prefix=settings.API_V1_PREFIX)

@app.get("/", tags=["Root"])
def root():
    is_connected, msg = check_supabase_connection()
    return {
        "status": "ok",
        "service": settings.PROJECT_NAME,
        "database_mode": "SUPABASE_CONNECTED" if is_connected else "IN_MEMORY_FALLBACK",
        "database_status": msg,
        "supabase_url": settings.SUPABASE_URL,
        "version": "1.0.0",
        "docs": "/docs",
        "api_endpoints": {
            "kriteria": f"{settings.API_V1_PREFIX}/kriteria",
            "alternatif": f"{settings.API_V1_PREFIX}/alternatif",
            "template_excel": f"{settings.API_V1_PREFIX}/alternatif/template-excel",
            "ahp_default": f"{settings.API_V1_PREFIX}/spk/ahp/default-matrix",
            "topsis_results": f"{settings.API_V1_PREFIX}/spk/topsis/results",
            "export_excel": f"{settings.API_V1_PREFIX}/spk/export/excel",
            "export_pdf": f"{settings.API_V1_PREFIX}/spk/export/pdf"
        }
    }

@app.get("/api/health", tags=["Root"])
def health_check():
    is_connected, msg = check_supabase_connection()
    return {
        "status": "ok",
        "database_mode": "SUPABASE_CONNECTED" if is_connected else "IN_MEMORY_FALLBACK",
        "database_status": msg,
        "environment": settings.APP_ENV
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=settings.PORT, reload=True)
