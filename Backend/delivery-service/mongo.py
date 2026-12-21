from motor.motor_asyncio import AsyncIOMotorClient
from config import MONGO_URL

db = AsyncIOMotorClient(MONGO_URL)["foodgo_tracking"]
events = db["tracking_events"]        # TrackingEvent (chronologie)
positions = db["courier_positions"]   # CourierPosition (GPS)
processed = db["processed_events"]    # idempotence