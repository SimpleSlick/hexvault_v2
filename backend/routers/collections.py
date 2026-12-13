from fastapi import Depends, HTTPException, APIRouter
from sqlmodel import Session, select, func
from datetime import datetime, timezone

from models import Collection, CollectionLink, Subscription, SubsPlan
from database import get_session

router = APIRouter(prefix="/collections", tags=["collections"])

def get_user_plan(
        user_id: int,
        session: Session = Depends(get_session)
) -> SubsPlan:
    sub = session.exec(
        select(Subscription)
        .where(Subscription.user_id == user_id)
        .where(Subscription.status == "active")
        .order_by(Subscription.user_id.desc())
    ).first()

    if not sub:
        freePlan = session.exec(
            select(SubsPlan)
            .where(SubsPlan.plan_name == "free")
        ).first()

        if not freePlan:
            raise HTTPException(status_code=500, detail="Free plan not found in subs plan, seed it first")
        return freePlan

    plan = session.get(SubsPlan, sub.plan_id)
    if not plan:
        raise HTTPException(status_code=500, detail="Plan not found for subscription")

    return plan

def upgrade_error(
        limit_type: str,
        current: int,
        limit: int,
        plan_name: str
):
    raise HTTPException(
        status_code=400,
        detail={
            "code": "UPGRADE REQUIRED",
            "limit_type": limit_type,
            "current": current,
            "limit": limit,
            "plan_name": plan_name,
            "message": f"Limit Reached: {limit_type} {current}/{limit} on {plan_name} plan. Upgrade to continue"
        }
    )

# get all the user collections
@router.get("")
def lists_collection(
        user_id: int,
        session: Session = Depends(get_session)
):
    collection = session.exec(
        select(Collection).where(Collection.user_id == user_id)
    ).all()

    return collection

# create collection
@router.post("")
def create_collection(
        user_id: int,
        data: dict,
        session: Session = Depends(get_session)
):
    # check the count first
    count = session.exec(
        select(func.count()).select_from(Collection)
        .where(Collection.user_id == user_id)
    ).one()

    plan = get_user_plan(user_id, session)

    if count >= plan.max_collection:
        upgrade_error("max_collection", count, plan.max_collection, plan.plan_name)

    collection = Collection(
        user_id=user_id,
        name=data.get("name", "Untitled"),
        description=data.get("description"),
        color=data.get("colors", []),
        tags=data.get("tags", []),
        created_at=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc)
    )
    session.add(collection)
    session.commit()
    session.refresh(collection)
    return collection

# add palette to the collection
@router.post("/{collection_id}/palettes")
def add_palette_to_collection(
        collection_id: int,
        user_id: int,
        data:dict,
        session: Session = Depends(get_session)
):
    collection = session.get(Collection, collection_id)
    if not collection or collection.user_id != user_id:
        raise HTTPException(status_code=404, detail="Collection not found")

    palette_id = data.get("palette_id")
    if not palette_id:
        raise HTTPException(status_code=400, detail="Palette_id Required")

    existing = session.get(Collection, collection_id)
    if existing:
        return {"message": "palette already in collection"}

    count_in_this = session.exec(
        select(func.count()).select_from(CollectionLink)
        .where(CollectionLink.collection_id == collection_id)
    ).one()

    count_total = session.exec(
        select(func.count(func.distinct(CollectionLink.palette_id)))
        .select_from(CollectionLink)
        .join(Collection, Collection.collection_id == CollectionLink.collection_id)
        .where(Collection.user_id == user_id)
    ).one()

    plan = get_user_plan(user_id, session)

    if count_in_this >= plan.max_palette_per_collection:
        upgrade_error("max_palette_per_collection", count_in_this, plan.max_palette_per_collection, plan.plan_name)

    if count_total >= plan.max_user_palettes:
        upgrade_error("max_palette_user", count_total, plan.max_user_palettes, plan.plan_name)

    link = CollectionLink(collection_id=collection_id, palette_id=palette_id)
    session.add(link)
    collection.updated_at = datetime.now(timezone.utc)
    session.commit()

    return {"message": "palette added", "collection_id": collection_id, "palette_id": palette_id}

# remove palette
@router.delete("/{collection_id}/palettes/{palette_id}")
def remove_from_collection(
        collection_id: int,
        palette_id: int,
        user_id: int,
        session: Session = Depends(get_session)
):
    collection = session.get(Collection, collection_id)
    if not collection or collection.user_id != user_id:
        raise HTTPException(status_code=404, detail="Collection not found")

    link = session.get(CollectionLink, (collection_id, palette_id))
    if not link:
        raise HTTPException(status_code=404, detail="Palette not in this collection")

    session.delete()
    collection.updated_at = datetime.now(timezone.utc)
    session.commit()

    return {"message": "palette removed"}

# delete collection
@router.delete("/{collection_id}")
def delete_collection(
        collection_id: int,
        user_id: int,
        session: Session = Depends(get_session)
):
    collection = session.get(Collection, collection_id)
    if not collection or collection.user_id != user_id:
        raise HTTPException(status_code=404, detail="Collection not found")

    links = session.exec(
        select(CollectionLink)
        .where(CollectionLink.collection_id == collection_id)
    ).all()
    for link in links:
        session.delete(link)

    session.delete(collection)
    session.commit()
    return {"message": "Collection deleted"}