from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlmodel import Session

from database import get_session
from dependencies import get_current_user
from services.limits import get_user_plan
from services.image_export_limit import check_image_template
from services.file_export_limit import (
    all_export_formats,
    can_export,
    check_export_format,
    get_all_plans,
    required_plan
)

router = APIRouter(prefix="/export", tags=["export"])

class ImageExportRequest(BaseModel):
    palette_id: int
    template: str

class FileExportRequest(BaseModel):
    format: str

@router.get("/image/template")
def my_templates(session: Session = Depends(get_session),
                 user=Depends(get_current_user)):
    plan = get_user_plan(user.user_id, session)
    return {
        "plan": plan.plan_name,
        "allowed_templates": plan.allowed_image_templates or [],
    }

@router.post("/image")
def export_image(body: ImageExportRequest,
                 session: Session = Depends(get_session),
                 user=Depends(get_current_user)):
    result = check_image_template(user.user_id, body.template, session)
    return {**result, "palette_id": body.palette_id}

@router.get("/file/formats")
def my_formats(session: Session = Depends(get_session),
               user=Depends(get_current_user)):
    plan = get_user_plan(user.user_id, session)
    plans = get_all_plans(session)
    return {
        "plan": plan.plan_name,
        "formats": [
            {
                "format": f,
                "allowed": can_export(plan, f),
                "required_plan": required_plan(plans, f),
            }
            for f in all_export_formats(plans)
        ],
    }

@router.post("/file")
def export_file(body: FileExportRequest,
                session: Session = Depends(get_session),
                user=Depends(get_current_user)):
    return check_export_format(user.user_id, body.format, session)
