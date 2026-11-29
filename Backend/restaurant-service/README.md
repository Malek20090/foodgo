# MS1 – restaurant-service

**Responsable :** Hanin Saidi · **Port :** 8081 · **Base :** H2 (mémoire)

Catalogue : restaurants, catégories, plats, disponibilité et note moyenne.

## Entités
`Restaurant` (avec `averageRating`, `reviewCount`), `Category`, `Dish`

## Endpoints (via la Gateway `http://localhost:8080`)
| Méthode | Endpoint | Rôle | Description |
|---|---|---|---|
| GET | `/api/restaurants?city=&category=` | public | Liste des restaurants actifs |
| GET | `/api/restaurants/{id}` | public | Détail |
| POST | `/api/restaurants` | RESTAURANT_OWNER | Créer (PENDING) |
| PUT | `/api/restaurants/{id}` | RESTAURANT_OWNER | Modifier |
| PATCH | `/api/restaurants/{id}/status` | ADMIN | Valider / suspendre |
| DELETE | `/api/restaurants/{id}` | ADMIN | Supprimer |
| GET | `/api/restaurants/{id}/dishes` | public | Menu |
| POST | `/api/restaurants/{id}/dishes` | RESTAURANT_OWNER | Ajouter un plat |
| PUT | `/api/dishes/{id}` | RESTAURANT_OWNER | Modifier un plat |
| PATCH | `/api/dishes/{id}/availability` | RESTAURANT_OWNER | Disponibilité |
| GET | `/api/dishes/batch?ids=` | interne | Prix/dispo pour order-service |

Swagger : `http://localhost:8081/swagger-ui.html`

## Communication
- **Synchrone :** Appelé par order-service (`/api/dishes/batch`) et delivery-service (`/api/restaurants/{id}`).
- **Asynchrone :** Consomme `review.created` pour mettre à jour `averageRating` et `reviewCount`.

## Structure prévue
```
restaurant-service/
├── src/main/java/tn/esprit/foodgo/restaurant/
│   ├── controller/   ├── service/   ├── repository/
│   ├── entity/       ├── dto/       ├── mapper/
│   ├── client/       (OpenFeign)    └── messaging/ (RabbitMQ)
├── src/main/resources/application.yml   (nom + import Config Server)
├── Dockerfile
└── pom.xml
```

> Le code sera ajouté après la validation de la conception (séance 4).
