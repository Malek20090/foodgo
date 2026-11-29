# MS5 – tracking-service

**Responsable :** Groupe · **Port :** 8085 · **Base :** MongoDB 7 (`foodgo_tracking`)

Technologie avancée : chronologie des événements de chaque commande, positions GPS des livreurs, statistiques (agrégations MongoDB, index 2dsphere).

## Entités
Documents `TrackingEvent`, `CourierPosition`

## Endpoints (via la Gateway `http://localhost:8080`)
| Méthode | Endpoint | Rôle | Description |
|---|---|---|---|
| GET | `/api/tracking/order/{orderId}` | CLIENT, ADMIN | Chronologie |
| GET | `/api/tracking/order/{orderId}/position` | CLIENT | Dernière position |
| POST | `/api/tracking/positions` | COURIER | Envoyer sa position |
| GET | `/api/tracking/stats?from=&to=` | ADMIN | Statistiques |

Swagger : `http://localhost:8085/swagger-ui.html`

## Communication
- **Synchrone :** Aucun appel sortant.
- **Asynchrone :** Consomme tous les événements de l'exchange `foodgo.events`.

## Structure prévue
```
tracking-service/
├── src/main/java/tn/esprit/foodgo/tracking/
│   ├── controller/   ├── service/   ├── repository/
│   ├── entity/       ├── dto/       ├── mapper/
│   ├── client/       (OpenFeign)    └── messaging/ (RabbitMQ)
├── src/main/resources/application.yml   (nom + import Config Server)
├── Dockerfile
└── pom.xml
```

> Le code sera ajouté après la validation de la conception (séance 4).
