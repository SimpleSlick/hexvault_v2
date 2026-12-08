from fastapi import APIRouter, Depends
from sqlmodel import Session, select
from database import get_session
from models import PaletteStorage, Tag, PaletteLink

router = APIRouter(prefix="/palette", tags=["palettes"])

@router.get("/search")
def search_palettes(q: str, session: Session = Depends(get_session)):
    pattern = f"%{q}%"

    by_palette_name = session.exec(
        select(PaletteStorage)
        .where(PaletteStorage.palette_name.ilike(pattern))
    ).all()

    by_tag = session.exec(
        select(PaletteStorage)
        .join(PaletteLink, PaletteLink.palette_id == PaletteStorage.palette_id)
        .join(Tag, Tag.tag_id == PaletteLink.tag_id)
        .where(Tag.tag_name.ilike(pattern))
        .distinct()
    ).all()

    by_description = session.exec(
        select(PaletteStorage)
        .where(PaletteStorage.description.ilike(pattern))
    ).all()

    return{
        "by_palette_name": by_palette_name,
        "by_tag": by_tag,
        "by_description": by_description
    }