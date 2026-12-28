from datetime import datetime
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session
from database import get_db
from models import Courier, Delivery
from security import require_roles
from messaging import try_assign, publish

router = APIRouter(prefix="/api/couriers", tags=["couriers"])

class CourierIn(BaseModel):
    userId: str | None = None
    name: str
    phone: str | None = None

class AvailabilityIn(BaseModel):
    available: bool

def out(c: Courier):
    return {"id": c.id, "userId": c.user_id, "name": c.name,
            "phone": c.phone, "available": c.available}

ACTIVE = ("ASSIGNED", "PICKED_UP", "ON_THE_WAY")

@router.get("")
def list_couriers(db: Session = Depends(get_db), _=Depends(require_roles("ADMIN"))):
    """ADMIN : livreurs + course en cours et livraisons du jour (pour le dashboard)."""
    today = datetime.utcnow().date()
    res = []
    for c in db.query(Courier).all():
        ds = db.query(Delivery).filter(Delivery.courier_id == c.id).all()
        res.append({**out(c),
                    "busy": any(d.status in ACTIVE for d in ds),
                    "today": sum(1 for d in ds if d.status == "DELIVERED"
                                 and d.created_at and d.created_at.date() == today)})
    return res

@router.post("", status_code=201)
def create_courier(body: CourierIn, db: Session = Depends(get_db),
                   _=Depends(require_roles("ADMIN"))):
    c = Courier(user_id=body.userId, name=body.name, phone=body.phone)
    db.add(c)
    db.commit()
    return out(c)

@router.patch("/me/availability")
async def set_availability(body: AvailabilityIn, db: Session = Depends(get_db),
                           user=Depends(require_roles("COURIER"))):
    c = db.query(Courier).filter_by(user_id=user["sub"]).first()
    if not c:  # création automatique au premier appel
        c = Courier(user_id=user["sub"], name=user.get("preferred_username", "livreur"))
        db.add(c)
        db.flush()
    c.available = body.available
    # s'il y a une livraison en attente, on l'affecte tout de suite
    if c.available:
        d = db.query(Delivery).filter_by(status="PENDING").order_by(Delivery.id).first()
        if d:
            d.courier_id, d.status = c.id, "ASSIGNED"
            c.available = False
            db.commit()
            await publish("delivery.status.changed", {
                "deliveryId": d.id, "orderId": d.order_id,
                "status": d.status, "courierId": c.id,
                "courierUserId": c.user_id})
            return out(c)
    db.commit()
    return out(c)