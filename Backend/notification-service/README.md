# MS7 – notification-service

**Responsable :** Yassmine Gragba · **Port :** 8087 · **Base :** H2 (mémoire)

Notifications des utilisateurs (client, restaurateur, livreur) : « nouvelle commande », « commande acceptée », « livreur en route », « commande livrée »… Chaque événement RabbitMQ reçu devient une notification pour la bonne personne. Gère aussi les préférences de notification.

## Entités
`Notification`, `NotificationPreference`, enum `NotificationType`

## Endpoints (via la Gateway `http://localhost:8080`)
| Méthode | Endpoint | Rôle | Description |
|---|---|---|---|
| GET | `/api/notifications/me?unread=` | connecté | Mes notifications |
| GET | `/api/notifications/me/count` | connecté | Nombre de non lues |
| PATCH | `/api/notifications/{id}/read` | connecté | Marquer comme lue |
| PATCH | `/api/notifications/me/read-all` | connecté | Tout marquer comme lu |
| DELETE | `/api/notifications/{id}` | connecté | Supprimer |
| GET | `/api/notifications/me/preferences` | connecté | Mes préférences |
| PUT | `/api/notifications/me/preferences` | connecté | Modifier mes préférences |
| POST | `/api/notifications` | ADMIN | Envoyer une annonce |

Swagger : `http://localhost:8087/swagger-ui.html`

## Communication
- **Synchrone :** aucun appel sortant (les événements contiennent déjà `customerId`, `restaurantId`, `courierId`).
- **Asynchrone :** consomme `order.created`, `payment.completed`, `payment.failed`, `order.status.changed`, `delivery.status.changed` et crée les notifications (traitement idempotent).

## Structure prévue
```
notification-service/
├── src/main/java/tn/esprit/foodgo/notification/
│   ├── controller/   ├── service/   ├── repository/
│   ├── entity/       ├── dto/       ├── mapper/
│   ├── client/       (OpenFeign)    └── messaging/ (RabbitMQ)
├── src/main/resources/application.yml   (nom + import Config Server)
├── Dockerfile
└── pom.xml
```

> Le code sera ajouté après la validation de la conception (séance 4).
