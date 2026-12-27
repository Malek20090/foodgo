from datetime import datetime, timedelta
from typing import Literal
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from database import get_db
from models import Courier, Delivery
from security import require_roles
from messaging import publish

router = APIRouter(prefix="/api/deliveries", tags=["deliveries"])

NEXT = {"ASSIGNED": "PICKED_UP", "PICKED_UP": "ON_THE_WAY", "ON_THE_WAY": "DELIVERED"}

class AssignIn(BaseModel):
    courierId: int

class StatusIn(BaseModel):
    status: Literal["PICKED_UP", "ON_THE_WAY", "DELIVERED"]

def out(d: Delivery):  # JSON attendu par le front
    return {"id": d.id, "orderId": d.order_id, "restaurantName": d.restaurant_name,
            "address": d.address, "fee": d.fee, "status": d.status,
            "courierName": d.courier.name if d.courier else None}

@router.get("/me")
def my_deliveries(db: Session = Depends(get_db), user=Depends(require_roles("COURIER"))):
    c = db.query(Courier).filter_by(user_id=user["sub"]).first()
    if not c:
        return []
    return [out(d) for d in db.query(Delivery).filter_by(courier_id=c.id)
            .order_by(Delivery.id.desc())]

@router.get("/order/{order_id}")
def by_order(order_id: int, db: Session = Depends(get_db),
             _=Depends(require_roles("CLIENT", "ADMIN", "COURIER"))):
    d = db.query(Delivery).filter_by(order_id=order_id).first()
    if not d:
        raise HTTPException(404, "Livraison introuvable")
    return out(d)

@router.patch("/{delivery_id}/assign")
async def assign(delivery_id: int, body: AssignIn, db: Session = Depends(get_db),
                 _=Depends(require_roles("ADMIN"))):
    d, c = db.get(Delivery, delivery_id), db.get(Courier, body.courierId)
    if not d or not c:
        raise HTTPException(404, "Livraison ou livreur introuvable")
    d.courier_id, d.status = c.id, "ASSIGNED"
    c.available = False
    db.commit()
    await publish("delivery.status.changed", {
        "deliveryId": d.id, "orderId": d.order_id, "status": d.status, "courierId": c.id,
        "courierUserId": c.user_id})
    return out(d)

@router.patch("/{delivery_id}/status")
async def update_status(delivery_id: int, body: StatusIn, db: Session = Depends(get_db),
                        user=Depends(require_roles("COURIER"))):
    d = db.get(Delivery, delivery_id)
    c = db.query(Courier).filter_by(user_id=user["sub"]).first()
    if not d or not c or d.courier_id != c.id:
        raise HTTPException(404, "Livraison introuvable")
    if NEXT.get(d.status) != body.status:
        raise HTTPException(409, f"Transition interdite : {d.status} -> {body.status}")
    d.status = body.status
    if body.status == "DELIVERED":
        c.available = True
    db.commit()
    await publish("delivery.status.changed", {
        "deliveryId": d.id, "orderId": d.order_id, "status": d.status, "courierId": c.id,
        "courierUserId": c.user_id})
    return out(d)

DAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"]

@router.get("/me/earnings")
def my_earnings(db: Session = Depends(get_db), user=Depends(require_roles("COURIER"))):
    """Gains de la semaine en cours (lundi -> dimanche) : page « Mes gains » du front."""
    week = [{"day": day, "amount": 0.0, "count": 0} for day in DAYS]
    c = db.query(Courier).filter_by(user_id=user["sub"]).first()
    if not c:
        return week
    monday = (datetime.utcnow() - timedelta(days=datetime.utcnow().weekday())).replace(
        hour=0, minute=0, second=0, microsecond=0)
    for d in db.query(Delivery).filter(Delivery.courier_id == c.id, Delivery.status == "DELIVERED",
                                       Delivery.created_at >= monday):
        w = week[d.created_at.weekday()]
        w["amount"] += d.fee
        w["count"] += 1
    return week

@router.get("/{delivery_id}")
def get_delivery(delivery_id: int, db: Session = Depends(get_db),
                 _=Depends(require_roles("COURIER", "ADMIN"))):
    """Détail d'une course (page « Course » du livreur)."""
    d = db.get(Delivery, delivery_id)
    if not d:
        raise HTTPException(404, "Livraison introuvable")
    return out(d)
