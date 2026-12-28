# MS5 – reclamation-service (+ chat)

**Responsable :** Malek Knani · **Port :** 8088 · **Langage :** NestJS (TypeScript) · **Base :** MySQL `foodgo_reclamation`

Réclamations d'un client sur une commande (retard, plat manquant ou erroné…) et chat avec le support pour les traiter.

## Endpoints (préfixe `/api/reclamations`, via la Gateway `http://localhost:8080`)

| Méthode | Chemin | Rôle | Description |
|---|---|---|---|
| GET | `/ping` | public | Test : `pong` |
| POST | `/` | CLIENT | Créer une réclamation `{ orderId, type }` (la commande est vérifiée auprès d'order-service) |
| GET | `/me` | CLIENT | Mes réclamations |
| GET | `/?status=OUVERTE` | ADMIN | Toutes les réclamations (filtre optionnel) |
| GET | `/{id}` | CLIENT (la sienne), ADMIN | Détail |
| PATCH | `/{id}/status` | ADMIN | `{ status }` : OUVERTE → EN_COURS → RESOLUE / REJETEE |
| POST | `/{id}/messages` | CLIENT (la sienne), ADMIN | Message du chat `{ text }` (refusé si clôturée) |
| PATCH | `/{id}/messages/{messageId}` | l'auteur du message | Modifier `{ text }` : le message est marqué « modifié » (refusé si clôturée) |
| DELETE | `/{id}/messages/{messageId}` | l'auteur du message | Supprimer (refusé si clôturée) |

Swagger : `http://localhost:8088/swagger-ui` (bouton **Authorize** : token de `./scripts/get-token.ps1 client1` ou `admin1`)

## Communication avec les autres services

- **Keycloak** : JWT obligatoire (401), rôles `CLIENT` / `ADMIN` lus dans `realm_access.roles` (403).
- **order-service** (synchrone) : `GET /api/orders/{id}` avec le token du client ; adresse trouvée dans **Eureka** (`ORDER-SERVICE`). 404 / 403 / 503.
- **RabbitMQ** (asynchrone) : exchange topic `foodgo.events`, routing keys `reclamation.created` et `reclamation.status.changed`.
  JSON : `eventId, type, reclamationId, orderId, clientId, reclamationType, status, previousStatus, occurredAt`.
- **Chat temps réel** : Socket.IO sur `/api/reclamations/socket.io` (`auth: { token }`), évènements `join`, `leave`, `message` → reçoit `message`, `message.updated`, `message.deleted` et `status`.
- **Config Server** : `config-repo/reclamation-service.yml` + `application.yml` (chargés au démarrage).

## Lancer en local

```powershell
npm install
npm run start:dev
```
Prérequis : MySQL (XAMPP) avec une base vide `foodgo_reclamation`, et `start-dev.bat` (Keycloak, RabbitMQ, Eureka, Config, order-service).

## Tests

```powershell
npm test           # tests unitaires (service, order-service, guards)
npm run test:e2e   # API HTTP : 401 / 403 / 400 / 200
```
Les tests n'ont besoin ni de MySQL, ni de Keycloak, ni de RabbitMQ.

## Docker

```powershell
docker build -t foodgo/reclamation-service .
```

Variables d'environnement pour le Docker Compose (adapter les noms de services) :

| Variable | Exemple | Rôle |
|---|---|---|
| `CONFIG_SERVER_URL` | `http://config-server:8888` | Le reste de la config vient du Config Server |
| `SERVICE_HOST` | `reclamation-service` | Nom annoncé dans Eureka |
| `EUREKA_URL` | `http://eureka-server:8761/eureka` | Annuaire |
| `RABBITMQ_HOST` | `rabbitmq` | Événements |
| `DB_HOST` / `DB_PORT` | `mysql` / `3306` | MySQL (base `foodgo_reclamation` à créer) |
| `DB_USER` / `DB_PASSWORD` | `root` / `…` | Identifiants MySQL |
| `KEYCLOAK_ISSUER` | `http://localhost:8180/realms/foodgo` | Doit être l'issuer des tokens (celui vu par le navigateur) |
| `KEYCLOAK_JWKS_URL` | `http://keycloak:8080/realms/foodgo/protocol/openid-connect/certs` | Clés de Keycloak, jointes depuis le conteneur |
| `ORDER_SERVICE_URL` | `http://order-service:8082` | Secours si order-service n'est pas dans Eureka |
