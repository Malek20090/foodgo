# MS3 – delivery-service

**Responsable :** Rania Kachroud · **Port :** 8083 · **Base :** H2 (mémoire)

Livreurs, livraisons et affectation automatique d'un livreur disponible.

## Entités
`Courier`, `Delivery`, enums `DeliveryStatus`, `VehicleType`

## Endpoints (via la Gateway `http://localhost:8080`)
| Méthode | Endpoint | Rôle | Description |
|---|---|---|---|
| GET | `/api/couriers` | ADMIN | Liste des livreurs |
| POST | `/api/couriers` | ADMIN | Ajouter un livreur |
| PATCH | `/api/couriers/me/availability` | COURIER | Disponibilité |
| GET | `/api/deliveries/me` | COURIER | Mes livraisons |
| GET | `/api/deliveries/order/{orderId}` | CLIENT, interne | Livraison d'une commande |
| PATCH | `/api/deliveries/{id}/assign` | ADMIN | Affectation manuelle |
| PATCH | `/api/deliveries/{id}/status` | COURIER | PICKED_UP/ON_THE_WAY/DELIVERED |

Swagger : `http://localhost:8083/swagger-ui.html`

## Communication
- **Synchrone :** Appelle restaurant-service via OpenFeign (adresse de retrait) ; appelé par review-service (`/api/deliveries/order/{orderId}`).
- **Asynchrone :** Consomme `payment.completed`, `order.status.changed` ; publie `delivery.status.changed`.

## Structure prévue
```
delivery-service/
├── src/main/java/tn/esprit/foodgo/delivery/
│   ├── controller/   ├── service/   ├── repository/
│   ├── entity/       ├── dto/       ├── mapper/
│   ├── client/       (OpenFeign)    └── messaging/ (RabbitMQ)
├── src/main/resources/application.yml   (nom + import Config Server)
├── Dockerfile
└── pom.xml
```

> Le code sera ajouté après la validation de la conception (séance 4).
