from services.limits import get_user_plan, upgrade_error
from sqlmodel import Session, select, func

from models import UserPaletteLink, UserData

def check_colors_per_palette(user_id: int, color_count: int, session: Session):
    plan = get_user_plan(user_id, session)

    if color_count > plan.max_color_per_palette:
        upgrade_error(
            "max_color_per_palette",
            color_count,
            plan.max_color_per_palette,
            plan.plan_name
        )

    return {
        "allowed": True,
        "current": color_count,
        "limit": plan.max_color_per_palette,
        "plan": plan.plan_name
    }

def check_save_palette(user_id: int, session: Session):
    plan = get_user_plan(user_id, session)
    user = session.get(UserData, user_id)
    current = user.saved_palette_count

    if plan.max_saved_palettes is None:
        return {
            "current": None,
            "limit": None,
            "allowed": True,
            "plan": plan.plan_name
        }

    if current >= plan.max_saved_palettes:
        upgrade_error(
            "max_saved_palettes",
            current,
            plan.max_saved_palettes,
            plan.plan_name
        )

    if current >= plan.max_saved_palettes:
        upgrade_error(
            "max_save_palettes",
            current,
            plan.maxed_saved_palettes,
            plan.plan_name
        )

    return {
        "current": None,
        "limit": None,
        "allowed": True,
        "plan": plan.plan_name
    }