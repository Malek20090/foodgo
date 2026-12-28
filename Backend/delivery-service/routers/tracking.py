from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import func
from sqlalchemy.orm import Session
from database import get_db
from models import Courier, Delivery
from mongo import events, positions
from security import require_roles

router = APIRouter(prefix="/api/tracking", tags=["tracking"])

class PositionIn(BaseModel):
    orderId: int
    lat: float
    lng: float

@router.get("/order/{order_id}")
async def timeline(order_id: int, _=Depends(require_roles("CLIENT", "ADMIN"))):
    cursor = events.find({"orderId": order_id}, {"payload": 0}).sort("receivedAt", 1)
    items = await cursor.to_list(500)
    for i in items:
        i["id"] = i.pop("_id")
    return items

@router.get("/order/{order_id}/position")
async def last_position(order_id: int, _=Depends(require_roles("CLIENT"))):
    p = await positions.find_one({"orderId": order_id}, {"_id": 0}, sort=[("at", -1)])
    if not p:
        raise HTTPException(404, "Aucune position")
    return p

@router.post("/positions", status_code=201)
async def add_position(body: PositionIn, db: Session = Depends(get_db),
                       user=Depends(require_roles("COURIER"))):
    c = db.query(Courier).filter_by(user_id=user["sub"]).first()
    d = db.query(Delivery).filter_by(order_id=body.orderId).first()
    if not c or not d or d.courier_id != c.id:
        raise HTTPException(403, "Cette livraison n'est pas la tienne")
    await positions.insert_one({"orderId": body.orderId, "courierId": c.id,
                                "lat": body.lat, "lng": body.lng, "at": datetime.utcnow()})
    return {"ok": True}

@router.get("/stats")
async def stats(date_from: datetime | None = Query(None, alias="from"),
                date_to: datetime | None = Query(None, alias="to"),
                db: Session = Depends(get_db), _=Depends(require_roles("ADMIN"))):
    q = db.query(Delivery.status, func.count())
    mf = {}
    if date_from:
        q = q.filter(Delivery.created_at >= date_from)
        mf.setdefault("receivedAt", {})["$gte"] = date_from
    if date_to:
        q = q.filter(Delivery.created_at <= date_to)
        mf.setdefault("receivedAt", {})["$lte"] = date_to
    return {"deliveriesByStatus": dict(q.group_by(Delivery.status).all()),
            "events": await events.count_documents(mf)}