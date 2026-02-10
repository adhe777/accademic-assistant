from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from routes import auth_routes, content_routes
import os

app = FastAPI(title="AI Academic Assistant (FastAPI + MongoDB)")

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static
os.makedirs("uploads", exist_ok=True)
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

# Routes
app.include_router(auth_routes.router, prefix="/auth", tags=["Authentication"])
app.include_router(content_routes.router, prefix="/api", tags=["Content"]) # Frontend expects /api prefix from previous Django config maybe?
# Actually, frontend axios reverted to localhost:8000. Let's keep prefix explicit or adjust axios.
# Previous Django plan had /api. New plan: standard.
# Let's use /api prefix for content to be safe, or root?
# Frontend calls /register (auth) and /upload or /query.
# Let's check frontend calls in next steps. For now, following structure.

@app.get("/")
def read_root():
    return {"message": "FastAPI Backend Running with MongoDB isolation"}
