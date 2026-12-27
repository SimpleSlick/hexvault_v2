from fastapi import APIRouter, HTTPException, Depends
from sqlmodel import select, Session
from pydantic import BaseModel

from database import get_session
from models import SubsPlan, Subscription
from dependencies import get_current_user

router = APIRouter(prefix="/export", tags=["export"])


class ImageExportRequest(BaseModel):
    palette_id: int
    template: str


def get_user_plan(session: Session, user_id: int) -> SubsPlan | None:
    return session.exec(
        select(SubsPlan)
        .where(
            Subscription.user_id == user_id,
            Subscription.status == "active"
        )
    ).first()


def template_allowed(plan: SubsPlan | None, template: str) -> bool:
    if plan is None:
        return False
    allowed = plan.allowed_image_templates or []
    return "*" in allowed or template in allowed


@router.get("/image/templates")
def my_templates(
        session: Session = Depends(get_session),
        user=Depends(get_current_user)
):
    plan = get_user_plan(session, user.user_id)
    return {
        "plan": plan.plan_name if plan else "free",
        "allowed_templates": plan.allowed_image_templates if plan else []
    }


@router.post("/image")
def export_image(
        body: ImageExportRequest,
        session: Session = Depends(get_session),
        user=Depends(get_current_user)
):
    plan = get_user_plan(session, user.user_id)

    if not template_allowed(plan, body.template):
        raise HTTPException(
            status_code=403,
            detail={
                "code": "UPGRADE_REQUIRED",
                "feature": "image_export",
                "template": body.template,
                "current_plan": plan.plan_name if plan else "free",
            },
        )

    return {"ok": True, "template": body.template, "palette_id": body.palette_id}
