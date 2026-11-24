import sys
import os

# Tambahkan path root dan backend ke sys.path agar modul aplikasi terbaca oleh Vercel Python Runtime
current_dir = os.path.dirname(os.path.abspath(__file__))
root_dir = os.path.dirname(current_dir)
backend_dir = os.path.join(root_dir, "backend")

for path in [backend_dir, root_dir]:
    if path not in sys.path:
        sys.path.insert(0, path)

try:
    from app.main import app
except ImportError:
    from backend.app.main import app

# Instance FastAPI ASGI yang dieksekusi oleh Vercel
__all__ = ["app"]
