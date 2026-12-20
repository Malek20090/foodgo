# MS7 – payment-service (commun)

**Responsable :** Groupe · **Port :** 8084 · **Base :** MySQL 8 (`foodgo_payment`)

Paiements (carte simulée / à la livraison) et remboursements.

## Entités
`Payment`, `Refund`, enums `PaymentMethod`, `PaymentStatus`

## Endpoints (via la Gateway `http://localhost:8080`)
| Méthode | Endpoint | Rôle | Description |
|---|---|---|---|
| POST | `/api/payments` | CLIENT | Payer une commande |
| GET | `/api/payments/{id}` | CLIENT, ADMIN | Détail |
| GET | `/api/payments/order/{orderId}` | CLIENT, ADMIN | Paiement d'une commande |
| GET | `/api/payments/me` | CLIENT | Historique |
| POST | `/api/payments/{id}/refund` | ADMIN | Rembourser |

Swagger : `http://localhost:8084/swagger-ui.html`

## Communication
- **Synchrone :** Appelle order-service via OpenFeign (`/api/orders/{id}/summary`).
- **Asynchrone :** Publie `payment.completed`, `payment.failed`.

## Structure prévue
```
payment-service/
├── src/main/java/tn/esprit/foodgo/payment/
│   ├── controller/   ├── service/   ├── repository/
│   ├── entity/       ├── dto/       ├── mapper/
│   ├── client/       (OpenFeign)    └── messaging/ (RabbitMQ)
├── src/main/resources/application.yml   (nom + import Config Server)
├── Dockerfile
└── pom.xml
```

> Le code sera ajouté après la validation de la conception (séance 4).
