from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routers import auth, palette, saved, settings, collections, subscriptions, export, color_palette

app = FastAPI(title="HexVault_v2")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(palette.router)
app.include_router(saved.router)
app.include_router(settings.router)
app.include_router(collections.router)
app.include_router(subscriptions.router)
app.include_router(export.router)
app.include_router(color_palette.router)

@app.get("/")
def root():
    return{"message": "Hexvault v2 backend running"}

@app.get("/health")
def health_check():
    return {"status": "ok"}