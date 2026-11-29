# MS2 – order-service

**Responsable :** Mohamed Malek Tebbini · **Port :** 8082 · **Base :** H2 (mémoire)

Commandes et lignes de commande, cycle de vie de la commande.

## Entités
`Order`, `OrderLine`, enum `OrderStatus`

## Endpoints (via la Gateway `http://localhost:8080`)
| Méthode | Endpoint | Rôle | Description |
|---|---|---|---|
| POST | `/api/orders` | CLIENT | Créer une commande |
| GET | `/api/orders/{id}` | CLIENT, OWNER, ADMIN | Détail |
| GET | `/api/orders/me` | CLIENT | Historique |
| GET | `/api/orders/restaurant/{restaurantId}?status=` | RESTAURANT_OWNER | Commandes reçues |
| PATCH | `/api/orders/{id}/status` | RESTAURANT_OWNER | ACCEPTED/PREPARING/READY |
| PATCH | `/api/orders/{id}/cancel` | CLIENT | Annuler |
| GET | `/api/orders/{id}/summary` | interne | Montant pour payment-service |

Swagger : `http://localhost:8082/swagger-ui.html`

## Communication
- **Synchrone :** Appelle restaurant-service via OpenFeign ; appelé par payment-service.
- **Asynchrone :** Publie `order.created`, `order.status.changed` ; consomme `payment.completed`, `payment.failed`, `delivery.status.changed`.

## Structure prévue
```
order-service/
├── src/main/java/tn/esprit/foodgo/order/
│   ├── controller/   ├── service/   ├── repository/
│   ├── entity/       ├── dto/       ├── mapper/
│   ├── client/       (OpenFeign)    └── messaging/ (RabbitMQ)
├── src/main/resources/application.yml   (nom + import Config Server)
├── Dockerfile
└── pom.xml
```

> Le code sera ajouté après la validation de la conception (séance 4).
