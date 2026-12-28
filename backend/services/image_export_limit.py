from fastapi import HTTPException
from sqlmodel import Session

from services.limits import get_user_plan
from models import SubsPlan


def template_allowed(plan: SubsPlan, template: str) -> bool:
    allowed = plan.allowed_image_templates or []
    return "*" in allowed or template in allowed

def check_image_template(user_id: int, template: str, session: Session):
    plan = get_user_plan(user_id, session)
    if not template_allowed(plan, template):
        raise HTTPException(
            status_code=403,
            detail={
                "code": "UPGRADE_REQUIRED",
                "feature": "image_export",
                "template": template,
                "current_plan": plan.plan_name,
            },
        )
    return {"ok": True, "template": template, "plan": plan.plan_name}