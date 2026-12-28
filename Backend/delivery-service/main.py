from contextlib import asynccontextmanager
from fastapi import FastAPI
import py_eureka_client.eureka_client as eureka_client
from config import EUREKA_URL, SERVICE_HOST, SERVICE_IP
from database import Base, engine
import models, messaging
from routers import couriers, deliveries, tracking

@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(engine)
    await eureka_client.init_async(
        eureka_server=EUREKA_URL,
        app_name="delivery-service",
        instance_host=SERVICE_HOST,
        instance_ip=SERVICE_IP,
        instance_port=8083)
    await messaging.start()
    yield
    await messaging.stop()
    await eureka_client.stop_async()

app = FastAPI(
    title="delivery-service", lifespan=lifespan,
    swagger_ui_init_oauth={"clientId": "foodgo-frontend",
                           "usePkceWithAuthorizationCodeGrant": True})

app.include_router(couriers.router)
app.include_router(deliveries.router)
app.include_router(tracking.router)

@app.get("/api/deliveries/ping", tags=["test"])
def ping():
    return "pong"