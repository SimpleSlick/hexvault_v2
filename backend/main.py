from fastapi import FastAPI;
from fastapi.middleware.cors import CORSMiddleware;

from routers import auth,palette, saved

app = FastAPI(title="HexVault_v2");

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/auth", tags=["auth"])
app.include_router(palette.router, prefix="/palette", tags=["palette"])
app.include_router(saved.router, prefix="/saved", tags=["saved"])

@app.get("/")
def root():
    return{"message": "Hexvault v2 backend running"}

@app.get("/health")
def health_check():
    return {"status": "ok"}