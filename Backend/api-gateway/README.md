# api-gateway

**Spring Cloud Gateway · port 8080** · Responsabilité : Groupe

Point d'entrée unique. Routes `lb://` vers chaque microservice, validation des JWT Keycloak (OAuth2 Resource Server), CORS pour l'application Angular.

## Routes
| Chemin | Destination |
|---|---|
| `/api/restaurants/**`, `/api/dishes/**` | `lb://restaurant-service` |
| `/api/orders/**` | `lb://order-service` |
| `/api/couriers/**`, `/api/deliveries/**` | `lb://delivery-service` |
| `/api/payments/**` | `lb://payment-service` |
| `/api/reviews/**` | `lb://review-service` |
| `/api/notifications/**` | `lb://notification-service` |
| `/api/tracking/**` | `lb://delivery-service` |
| `/api/reclamations/**` | `lb://reclamation-service` |
| `/api/recrutement/**` | `lb://recrutement-service` |

> Le code sera ajouté après la validation de la conception (séance 4).
