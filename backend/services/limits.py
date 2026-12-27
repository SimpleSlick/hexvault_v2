from fastapi import HTTPException
from sqlmodel import select, Session

from models import SubsPlan, Subscription

def get_user_plan(user_id: int, session: Session) -> SubsPlan:
    sub = session.exec(
        select(Subscription)
        .where(Subscription.user_id == user_id)
        .where(Subscription.status == "active")
        .order_by(Subscription.subscription_id.desc())
    ).first()

    if not sub:
        free = session.exec(
            select(SubsPlan)
            .where(SubsPlan.plan_name == "free")
        )
        if not free:
            raise HTTPException(status_code=500, detail="Free plan not found, seed it first")
        return free

    plan = session.get(SubsPlan, sub.plan_id)
    if not plan:
        raise HTTPException(status_code=500, detail="Plan not found for subscription")

    return plan

def upgrade_error(limit_type: str, current: int, limit: int, plan_name: str):
    raise HTTPException(
        status_code=400,
        detail={
            "code": "UPGRADE_REQUIRED",
            "limit_type": limit_type,
            "current": current,
            "limit": limit,
            "plan_name": plan_name,
            "message": f"Limit reached: {limit_type} {current}/{limit} on {plan_name} plan. Upgrade to continue"
        }
    )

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