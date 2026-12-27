from fastapi import HTTPException, Depends, APIRouter
from sqlmodel import Session, select
from datetime import datetime, timezone, timedelta

from models import SubsPlan, Subscription
from database import get_session
from services.limits import check_colors_per_palette

router = APIRouter(prefix="/subscription", tags=["Subscriptions"])

# show all plans
@router.get("/plans")
def list_plans(
        session: Session = Depends(get_session)
):
    plans = session.exec(
        select(SubsPlan)
        .order_by(SubsPlan.plan_id)
    ).all()

    return plans

# to show the current plan of the user
@router.get("/current")
def get_current(
        user_id: int,
        session: Session = Depends(get_session)
):
    sub = session.exec(
        select(Subscription)
        .where(Subscription.user_id == user_id)
        .where(Subscription.status == "active")
        .order_by(Subscription.subscription_id.desc())
    ).first()

    if not sub:
        # no order yet -> treats as free plan
        free = session.exec(
            select(SubsPlan)
            .where(SubsPlan.plan_name == "free")
        ).first()

        return {
            "user_id": user_id,
            "plan": free,
            "status": "active",
            "starts_at": None,
            "ends_at": None,
            "message": "default free plan, no subscription yet"
        }

    plan = session.get(SubsPlan, sub.plan_id)
    return {
        "user_id": user_id,
        "subscription_id": sub.subscription_id,
        "plan": plan,
        "status": sub.status,
        "starts_at": sub.starts_at,
        "ends_at": sub.ends_at,
    }

# subscribe / upgrade / downgrade
@router.post("/subscribe")
def subscribe(
        user_id: int,
        data: dict,
        session: Session = Depends(get_session)
):
    plan_id = data.get("plan_id")
    if not plan_id:
        raise HTTPException(status_code=400, detail="Plan id required")

    plan = session.get(SubsPlan, plan_id)
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")

    current = session.exec(
        select(Subscription)
        .where(Subscription.user_id == user_id)
        .where(Subscription.status == "active")
        .order_by(Subscription.subscription_id.desc())
    ).first()

    if current and current.plan_id == plan_id:
        return {"message": f"Already on {plan.plan_name} plan"}

    if plan.price_inr > 0 and data.get("payment") != "fake_success":
        raise HTTPException(status_code=402, detail="payment required - send payment: fake_success for TP demo")

    now = datetime.now(timezone.utc)

    # cancel old subs, keep it for history
    if current:
        current.status = "cancelled"

    # calculate ends at
    if plan.plan_name == "free":
        ends_at = None
    elif plan.plan_name == "lifetime":
        ends_at = None
    else:
        ends_at = timedelta(minutes=5)

    new_sub = Subscription(
        user_id=user_id,
        plan_id=plan_id,
        status="active",
        starts_at=now,
        ends_at=ends_at,
        created_at=now
    )
    session.add(new_sub)
    session.commit()
    session.refresh(new_sub)

    return {
        "message": f"subscribed to {plan.plan_name}",
        "subscription": new_sub,
        "plan": plan
    }

# cancel subscription
@router.post("/cancel")
def cancel(
        user_id: int,
        session: Session = Depends(get_session)
):
    now = datetime.now(timezone.utc)

    current = session.exec(
        select(Subscription)
        .where(Subscription.user_id == user_id)
        .where(Subscription.status == "active")
        .order_by(Subscription.subscription_id.desc())
    ).first()

    if not current:
        return {"message": "already on free plan"}

    # already free -> just cancel it no new row needed
    free_plan = session.exec(
        select(SubsPlan).where(SubsPlan.plan_name == "free")
    ).first()

    if current.plan_id == free_plan.plan_id:
        current.status = "cancelled"
        session.commit()
        return {"message": "cancelled"}

    # paid cancel it, create a free row
    free_sub = Subscription(
        user_id=user_id,
        plan_id=free_plan.plan_id,
        status="active",
        starts_at=now,
        ends_at=None,
        created_at=now
    )
    session.add(free_sub)
    session.commit()
    session.refresh(free_sub)

    return {"message": "cancelled moved back to free", "subscription": free_sub}

@router.post("/check/colors-per-palette")
def check_colors(user_id: int, data: dict, session: Session = Depends(get_session)):
    return check_colors_per_palette(user_id, data.get("color_count", 0), session)