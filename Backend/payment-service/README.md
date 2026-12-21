# MS4 – payment-service (commun)

**Port :** 8084 · **Base :** H2 en dev (MySQL 8 `foodgo_payment` avec le profil `mysql`)

Paiement simulé des commandes (carte ou espèces) et remboursements.

## Endpoints
| Méthode | Endpoint | Rôle | Description |
|---|---|---|---|
| POST | `/api/payments` | CLIENT | Payer une commande : `{ "orderId": 1, "method": "CARD" }` |
| GET | `/api/payments/me` | CLIENT | Mes paiements |
| GET | `/api/payments/{id}` | CLIENT (les siens), ADMIN | Détail |
| GET | `/api/payments/order/{orderId}` | CLIENT (les siens), ADMIN | Paiements d'une commande |
| GET | `/api/payments` | ADMIN | Tous les paiements |
| POST | `/api/payments/{id}/refund` | ADMIN | Rembourser |

Swagger : `http://localhost:8084/swagger-ui.html`

## Règles
- Le montant n'est jamais envoyé par le client : il est lu dans order-service (`GET /api/orders/{id}/summary`, OpenFeign + circuit breaker, token du client transmis).
- On ne paie que sa propre commande (403 sinon), au statut `CREATED`, et une seule fois (409 sinon).
- Paiement simulé : une carte au-dessus de 500 DT est refusée (`FAILED`), pour pouvoir tester `payment.failed`.

## Événements publiés (exchange `foodgo.events`)
| Routing key | Quand | Qui écoute |
|---|---|---|
| `payment.completed` | paiement accepté | order-service (→ PAID), delivery-service, notification-service |
| `payment.failed` | carte refusée | notification-service |
| `payment.refunded` | remboursement admin | notification-service |

JSON : `{ "eventId", "type", "paymentId", "orderId", "clientId", "amount", "method", "occurredAt" }`
