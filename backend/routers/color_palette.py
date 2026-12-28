from fastapi import APIRouter, Depends
from sqlmodel import Session
from services.palette_color_limit import check_colors_per_palette

from database import get_session

router = APIRouter(prefix="/palette", tags=["Palette"])

@router.post("/check/colors-per-palette")
def check_colors(user_id: int, data: dict, session: Session = Depends(get_session)):
    return check_colors_per_palette(user_id, data.get("color_count", 0), session)