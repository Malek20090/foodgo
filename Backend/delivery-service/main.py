from contextlib import asynccontextmanager
from fastapi import FastAPI
import py_eureka_client.eureka_client as eureka_client

@asynccontextmanager
async def lifespan(app: FastAPI):
    await eureka_client.init_async(
        eureka_server="http://localhost:8761/eureka",
        app_name="delivery-service",
        instance_host="localhost",
        instance_ip="127.0.0.1",
        instance_port=8083,
    )
    yield
    await eureka_client.stop_async()

app = FastAPI(title="delivery-service", lifespan=lifespan)

@app.get("/api/deliveries/ping")
def ping():
    return "pong"
    