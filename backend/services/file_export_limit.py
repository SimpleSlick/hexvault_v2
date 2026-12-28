from fastapi import HTTPException
from sqlmodel import Session, select

from models import SubsPlan
from services.limits import get_user_plan

def get_all_plans(session: Session) -> list[SubsPlan]:
    return session.exec(
        select(SubsPlan)
        .orderby(SubsPlan.price_inr)
    ).all()

def can_export(plan: SubsPlan, fmt: str) -> bool:
    allowed = plan.allowed_file_formats or []
    return "*" in allowed or fmt.lower() in allowed

def all_export_formats(plans: list[SubsPlan]) -> list[str]:
    formats = list[str] = []
    for plan in plans:
        for f in plan.allowed_file_formats or []:
            if f != "*" and f not in formats:
                format.append(f)
    return formats

def required_plan(plans: list[SubsPlan], fmt: str) -> str | None:
    for plan in plans:
        if can_export(plan, fmt):
            return plan.plan_name
    return None

def check_export_format(user_id: int, fmt: str, session: Session):
    fmt = fmt.lower().lstrip(".")
    plan = get_user_plan(user_id, session)
    plans = get_all_plans(session)

    if fmt not in all_export_formats(plans) and not can_export(plan, fmt):
        raise HTTPException(status_code=400, detail=f"Unknown file format: {fmt}")

    if not can_export(plan, fmt):
        raise HTTPException(
            status_code=403,
            detail={
                "code": "UPGRADE_REQUIRED",
                "limit_type": "export_format",
                "format": fmt,
                "plan_name": plan.plan_name,
                "required_plan": required_plan(plans, fmt),
                "message": f"{fmt.upper()} export is not available on {plan.plan_name} plan. Upgrade to {required_plan(plans, fmt)} to continue",
            }
        )

    return {
        "allowed": True,
        "format": fmt,
        "plan": plan.plan_name
    }
