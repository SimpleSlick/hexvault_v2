from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select
from datetime import datetime, timezone

# from file
from models import Settings
from database import get_session

router = APIRouter(prefix="/settings", tags=["settings"])

@router.get("")
def get_settings(
        user_id: int,
        session: Session = Depends(get_session)
):
    settings = session.get(Settings, user_id)
    if not settings:
        # not settings yet -> that means return empty
        return {"user_id": user_id, "preferences": {}}

    return settings

@router.patch("")
def save_or_update_settings(
        user_id: int,
        new_preferences: dict,
        session: Session = Depends(get_session)
):
    settings = session.get(Settings, user_id)

    if not settings:
        # if does not exist than -> create a new row
        settings = Settings(
            user_id=user_id,
            preferences=new_preferences,
            updated_at=datetime.now(timezone.utc)
        )
        session.add(settings)
    else:
        # if row exist -> merge the old + new
        merged = {**settings.preferences, **new_preferences}
        settings.preferences = merged
        settings.updated_at = datetime.now(timezone.utc)

    session.commit()
    session.refresh(settings)
    return settings

@router.post("/reset")
def reset_settings(
        user_id: int,
        session: Session = Depends(get_session)
):
    settings = session.get(Settings, user_id)

    if not settings:
        # no row -> insert one
        settings = Settings(
            user_id=user_id,
            preferences={},
            updated_at=datetime.now(timezone.utc)
        )
        session.add(settings)
    else:
        # if already present -> just update the file
        settings.preferences = {}
        settings.updated_at = datetime.now(timezone.utc)

    session.commit()
    session.refresh(settings)
    return settings