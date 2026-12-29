from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select

from database import get_session
from models import PaletteStorage, UserPaletteLink, UserData
from services.palette_color_limit import check_save_palette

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

    check_save_palette(user.user_id, session)

    link = UserPaletteLink(
        user_id=user.user_id,
        palette_id=palette.palette_id,
        saved_at=datetime.now(timezone.utc)
    )
    session.add(link)
    user.saved_palette_count += 1
    session.add(user)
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

@router.get("/check-on-login")
def check_on_login(email: str, session: Session = Depends(get_session)):
    user = _get_user(email, session)

    saved = session.exec(
        select(UserPaletteLink).where(UserPaletteLink.user_id == user.user_id)
    ).all()

    if not saved:
        return {"has_saved": False, "count": 0, "message": "No saved palettes"}

    return {
        "has_saved": True,
        "count": len(saved),
        "message": f"You have {len(saved)} saved palettes. Do you want to retrieve them?"
    }

@router.get("/my-palettes")
def get_my_palettes(email: str, session: Session = Depends(get_session)):
    user = _get_user(email, session)

    links = session.exec(
        select(UserPaletteLink)
        .where(UserPaletteLink.user_id == user.user_id)
        .order_by(UserPaletteLink.saved_at.desc())
    ).all()

    result = []
    for link in links:
        palette = session.get(PaletteStorage, link.palette_id)
        if palette:  # palette might have been deleted
            result.append({
                "palette_id": palette.palette_id,
                "palette_name": palette.palette_name,
                "color1": palette.color1,
                "color2": palette.color2,
                "color3": palette.color3,
                "color4": palette.color4,
                "color5": palette.color5,
                "saved_at": link.saved_at
            })

    return {"count": len(result), "palettes": result}