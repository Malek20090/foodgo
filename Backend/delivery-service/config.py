import os

EUREKA_URL = os.getenv("EUREKA_URL", "http://localhost:8761/eureka")
RABBIT_URL = os.getenv("RABBIT_URL", "amqp://guest:guest@localhost:5672/")
MONGO_URL = os.getenv("MONGO_URL", "mongodb://localhost:27017")
SQL_URL = os.getenv("SQL_URL", "sqlite:///./delivery.db")
EXCHANGE = "foodgo.events"
DEFAULT_FEE = float(os.getenv("DEFAULT_FEE", "5.0"))

KEYCLOAK = os.getenv("KEYCLOAK_URL", "http://localhost:8180") + "/realms/foodgo"
ISSUER = "http://localhost:8180/realms/foodgo"
CERTS_URL = KEYCLOAK + "/protocol/openid-connect/certs"

# Nom/adresse annoncés à Eureka (Docker : SERVICE_HOST=delivery-service)
SERVICE_HOST = os.getenv("SERVICE_HOST", "localhost")
SERVICE_IP = os.getenv("SERVICE_IP", "127.0.0.1")
# restaurant-service : nom du restaurant pour la livraison (GET public)
RESTAURANT_URL = os.getenv("RESTAURANT_URL", "http://localhost:8081")
