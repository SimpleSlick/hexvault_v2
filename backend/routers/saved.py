from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select

from database import get_session
from models import PaletteStorage, UserPaletteLink, UserData

router = APIRouter(prefix="/saved", tags=["Favorites"])

def _get_user(email: str, session: Session):
    user = session.exec(
        select(UserData)
        .where(UserData.email == email)
    ).first()

    if not user:
        raise HTTPException(status_code=404, detail="User Not Found")
    if user.status == "deleted":
        raise HTTPException(status_code=403, detail="Account deleted")
    if user.status == "deactivated":
        raise HTTPException(status_code=403, detail="Account deactivated")

@router.post("/save")
def save_palette(
        email: str,
        palette_id: int,
        session: Session = Depends(get_session)
):
    user = _get_user(email, session)

    palette = session.get(PaletteStorage, palette_id)
    if not palette:
        raise HTTPException(status_code=404, detail="Palette Not Found")

    # if already saved
    existing = session.exec(
        select(UserPaletteLink)
        .where(UserPaletteLink.user_id == user.user_id)
        .where(UserPaletteLink.palette_id == palette.palette_id)
    ).first()
    if existing:
        return {"message": "Already saved"}

    link = UserPaletteLink(
        user_id=user.user_id,
        palette_id=palette.palette_id,
        saved_at=datetime.now(timezone.utc)
    )
    session.add(link)
    session.commit()

    return {"message": "Palette saved"}

@router.post("/unsave")
def unsave_palette(email: str, palette_id: int, session: Session = Depends(get_session)):
    user = _get_user(email, session)

    link = session.exec(
        select(UserPaletteLink)
        .where(UserPaletteLink.user_id == user.user_id)
        .where(UserPaletteLink.palette_id == palette_id)
    ).first()
    if not link:
        raise HTTPException(status_code=404, detail="Palette not saved yet")

    session.delete(link)
    session.commit()
    return {"message": "Palette unsaved", "palette_id": palette_id}