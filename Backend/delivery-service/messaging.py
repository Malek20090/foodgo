import json, uuid, hashlib
from datetime import datetime, timezone
import aio_pika
from pymongo.errors import DuplicateKeyError
from config import RABBIT_URL, EXCHANGE, DEFAULT_FEE, RESTAURANT_URL
import httpx
from database import SessionLocal
from models import Courier, Delivery
from mongo import events, processed

_connection = None
_exchange = None

async def publish(key: str, payload: dict):
    body = {"eventId": str(uuid.uuid4()), "type": key,
            "occurredAt": datetime.now(timezone.utc).isoformat(), **payload}
    await _exchange.publish(
        aio_pika.Message(json.dumps(body).encode(), content_type="application/json"),
        routing_key=key)

def event_id_of(data: dict, raw: bytes) -> str:
    """eventId s'il existe, sinon une empreinte du message (eventId est facultatif)."""
    return data.get("eventId") or hashlib.sha1(raw).hexdigest()

async def first_time(scope: str, event_id: str) -> bool:
    try:
        await processed.insert_one({"_id": f"{scope}:{event_id}"})
        return True
    except DuplicateKeyError:
        return False

async def on_timeline(message: aio_pika.IncomingMessage):
    async with message.process():
        data = json.loads(message.body)
        try:
            await events.insert_one({
                "_id": event_id_of(data, message.body),
                "type": data.get("type", message.routing_key),
                "orderId": data.get("orderId"),
                "occurredAt": data.get("occurredAt"),
                "receivedAt": datetime.utcnow(),
                "payload": data})
        except DuplicateKeyError:
            pass

async def restaurant_name(restaurant_id) -> str:
    """order.created ne contient que restaurantId : on demande le nom à restaurant-service."""
    if not restaurant_id:
        return ""
    try:
        async with httpx.AsyncClient(timeout=3) as client:
            r = await client.get(f"{RESTAURANT_URL}/api/restaurants/{restaurant_id}")
            return r.json().get("name", "") if r.status_code == 200 else ""
    except Exception:
        return ""

async def find_order_info(order_id: int) -> dict:
    """Essaie de retrouver restaurant et adresse dans l'événement order.created."""
    ev = await events.find_one({"orderId": order_id, "type": "order.created"})
    p = (ev or {}).get("payload", {})
    name = p.get("restaurantName") or await restaurant_name(p.get("restaurantId"))
    return {"restaurant_name": name or "",
            "address": p.get("address") or p.get("deliveryAddress") or ""}

def try_assign(db, d: Delivery) -> bool:
    courier = db.query(Courier).filter_by(available=True).first()
    if not courier:
        return False
    d.courier_id, d.status = courier.id, "ASSIGNED"
    courier.available = False
    return True

async def create_and_assign(data: dict):
    order_id = data.get("orderId")
    info = await find_order_info(order_id)
    db = SessionLocal()
    try:
        if db.query(Delivery).filter_by(order_id=order_id).first():
            return
        d = Delivery(order_id=order_id, fee=DEFAULT_FEE, **info)
        db.add(d)
        db.flush()
        try_assign(db, d)
        db.commit()
        await publish("delivery.status.changed", {
            "deliveryId": d.id, "orderId": d.order_id,
            "status": d.status, "courierId": d.courier_id,
            "courierUserId": d.courier.user_id if d.courier else None})
    finally:
        db.close()

async def on_business(message: aio_pika.IncomingMessage):
    async with message.process():
        data = json.loads(message.body)
        if not await first_time("business", event_id_of(data, message.body)):
            return
        if message.routing_key == "payment.completed":
            await create_and_assign(data)
        elif message.routing_key == "order.status.changed" and data.get("status") == "READY":
            print(f"Commande {data.get('orderId')} prête : livreur prévenu")

async def start():
    global _connection, _exchange
    _connection = await aio_pika.connect_robust(RABBIT_URL)
    channel = await _connection.channel()
    _exchange = await channel.declare_exchange(
        EXCHANGE, aio_pika.ExchangeType.TOPIC, durable=True)

    timeline = await channel.declare_queue("delivery-service.timeline", durable=True)
    await timeline.bind(_exchange, "#")
    await timeline.consume(on_timeline)

    business = await channel.declare_queue("delivery-service.business", durable=True)
    await business.bind(_exchange, "payment.completed")
    await business.bind(_exchange, "order.status.changed")
    await business.consume(on_business)

async def stop():
    if _connection:
        await _connection.close()