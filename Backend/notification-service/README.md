# MS8 – notification-service (commun)

**Responsable :** Groupe (réalisé par Malek Knani) · **Port :** 8087 · **Langage :** Java 17 / Spring Boot · **Base :** H2 (mémoire en local, fichier dans Docker)

Notifications des utilisateurs (client, restaurateur, livreur), affichées par la cloche du front. Chaque événement RabbitMQ utile devient une notification pour la bonne personne.

## Endpoints (via la Gateway `http://localhost:8080`)
| Méthode | Endpoint | Rôle | Description |
|---|---|---|---|
| GET | `/api/notifications/ping` | public | Test : `pong` |
| GET | `/api/notifications/me?unread=` | connecté | Mes notifications (`true` = non lues, `false` = lues, sans = toutes) |
| GET | `/api/notifications/me/count` | connecté | Nombre de non lues |
| PATCH | `/api/notifications/{id}/read` | connecté | Marquer comme lue |
| PATCH | `/api/notifications/me/read-all` | connecté | Tout marquer comme lu |
| DELETE | `/api/notifications/{id}` | connecté | Supprimer |
| GET | `/api/notifications/me/preferences` | connecté | Mes préférences |
| PUT | `/api/notifications/me/preferences` | connecté | `{ commande, paiement, livraison, reclamation }` (true / false) |
| POST | `/api/notifications` | ADMIN | Annonce à un utilisateur `{ userId, title, body }` (`userId` = login ou id Keycloak) |

La notification d'un autre utilisateur répond 404. Swagger : `http://localhost:8087/swagger-ui.html` (bouton **Authorize**).

## Qui est prévenu ?
| Événement (exchange `foodgo.events`) | Client | Restaurateur | Livreur | Admin |
|---|---|---|---|---|
| `payment.completed` | Paiement accepté | Nouvelle commande | | |
| `payment.failed` / `payment.refunded` | Paiement refusé / Remboursement | | | |
| `order.status.changed` ACCEPTED | Commande acceptée | | | |
| `order.status.changed` READY | Commande prête | | Commande à récupérer | |
| `order.cancelled` | Commande annulée | Oui, si elle était payée | Oui, s'il est affecté | |
| `delivery.status.changed` ASSIGNED | Livreur trouvé | | Nouvelle livraison | |
| `delivery.status.changed` ON_THE_WAY / DELIVERED | En route / Livrée | | | |
| `reclamation.created` | | | | Nouvelle réclamation |
| `reclamation.status.changed` | En cours / Résolue / Rejetée | | | |

Les notifications Admin sont communes à tous les administrateurs : lue par l'un, elle est lue pour tous.

`order.created` ne prévient personne : il sert à retenir le client et le restaurant de la commande.

## Communication
- **RabbitMQ** : file `notification-service.events`. Un message déjà reçu (`eventId`) est ignoré ; un message en erreur va dans `notification-service.events.dlq`.
- **restaurant-service** (OpenFeign, via Eureka) : `GET /api/restaurants/{id}` pour connaître le propriétaire. S'il est éteint, le client est quand même prévenu.
- **Keycloak** : JWT obligatoire (401), annonce réservée à ADMIN (403).
- **Config Server** : `config-repo/notification-service.yml` + `application.yml`.

## Lancer et tester
Tout l'environnement : `start-dev.bat` à la racine. Le service seul, dans PowerShell :
```powershell
.\mvnw.cmd spring-boot:run
```
```powershell
.\mvnw.cmd test
```
Les tests n'ont besoin ni de RabbitMQ, ni de Keycloak, ni d'Eureka.

## Docker
Le service est dans le `docker-compose.yml` à la racine. L'image seule :
```powershell
docker build -t foodgo/notification-service .
```
