# reclamation-service (NestJS) – Malek Knani
# Construire :  docker build -t foodgo/reclamation-service .
# Lancer     :  docker run -p 8088:8088 -e CONFIG_SERVER_URL=http://config-server:8888 ... foodgo/reclamation-service

# ---------- Étape 1 : build (Node 24 + TypeScript) ----------
FROM node:24-alpine AS build
WORKDIR /app
# Dépendances d'abord (mises en cache tant que package*.json ne change pas)
COPY package.json package-lock.json ./
RUN npm ci
# Puis le code source, compilé dans dist/
COPY tsconfig.json tsconfig.build.json nest-cli.json ./
COPY src ./src
RUN npm run build
# On ne garde que les dépendances utiles en production
RUN npm prune --omit=dev

# ---------- Étape 2 : exécution (image légère) ----------
FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
# Utilisateur non-root (fourni par l'image node)
USER node
EXPOSE 8088
# Variables utiles (valeurs par défaut = localhost, à surcharger dans Docker Compose) :
#   CONFIG_SERVER_URL   http://config-server:8888   (le reste de la config vient du Config Server)
#   SERVICE_HOST        reclamation-service         (nom annoncé dans Eureka)
#   EUREKA_URL, RABBITMQ_HOST, DB_HOST, DB_USER, DB_PASSWORD, ORDER_SERVICE_URL
#   KEYCLOAK_ISSUER     http://localhost:8180/realms/foodgo (doit être l'issuer des tokens)
#   KEYCLOAK_JWKS_URL   http://keycloak:8080/realms/foodgo/protocol/openid-connect/certs
CMD ["node", "dist/main.js"]
