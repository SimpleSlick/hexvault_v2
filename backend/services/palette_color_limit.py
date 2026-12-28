from services.limits import get_user_plan, upgrade_error
from sqlmodel import Session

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