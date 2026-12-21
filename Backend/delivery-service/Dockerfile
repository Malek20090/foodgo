# delivery-service (FastAPI) – Rania Kachroud
FROM python:3.12-slim
WORKDIR /app
# Dépendances d'abord (mises en cache tant que requirements.txt ne change pas)
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
EXPOSE 8083
# Variables utiles (défaut = localhost) : EUREKA_URL, RABBIT_URL, MONGO_URL, KEYCLOAK_URL,
# SERVICE_HOST (nom annoncé à Eureka), RESTAURANT_URL
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8083"]
