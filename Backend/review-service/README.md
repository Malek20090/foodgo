# MS6 – review-service

**Responsable :** Ezdin Jlidi · **Port :** 8086 · **Base :** H2 (mémoire)

Avis et notes (1 à 5) laissés par les clients sur le restaurant et le livreur, après une commande livrée. Un seul avis par commande.

## Entités
`Review`

## Endpoints (via la Gateway `http://localhost:8080`)
| Méthode | Endpoint | Rôle | Description |
|---|---|---|---|
| POST | `/api/reviews` | CLIENT | Noter une commande livrée |
| GET | `/api/reviews/restaurant/{restaurantId}` | public | Avis d'un restaurant (paginés) |
| GET | `/api/reviews/restaurant/{restaurantId}/summary` | public | Note moyenne et nombre d'avis |
| GET | `/api/reviews/courier/{courierId}` | ADMIN, COURIER | Avis sur un livreur |
| GET | `/api/reviews/me` | CLIENT | Mes avis |
| PUT | `/api/reviews/{id}` | CLIENT | Modifier son avis |
| PATCH | `/api/reviews/{id}/visibility` | ADMIN | Modération |

Swagger : `http://localhost:8086/swagger-ui.html`

## Communication
- **Synchrone :** Appelle delivery-service via OpenFeign (`/api/deliveries/order/{orderId}`) pour vérifier que la commande est livrée et récupérer le livreur.
- **Asynchrone :** Publie `review.created` (consommé par restaurant-service et tracking-service).

## Structure prévue
```
review-service/
├── src/main/java/tn/esprit/foodgo/review/
│   ├── controller/   ├── service/   ├── repository/
│   ├── entity/       ├── dto/       ├── mapper/
│   ├── client/       (OpenFeign)    └── messaging/ (RabbitMQ)
├── src/main/resources/application.yml   (nom + import Config Server)
├── Dockerfile
└── pom.xml
```

> Le code sera ajouté après la validation de la conception (séance 4).
