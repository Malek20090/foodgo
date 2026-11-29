# Backend – Microservices FoodGo

| Dossier | Type | Port | Base | Responsable |
|---|---|---|---|---|
| `restaurant-service` | MS1 | 8081 | H2 | Hanin Saidi |
| `order-service` | MS2 | 8082 | H2 | Mohamed Malek Tebbini |
| `delivery-service` | MS3 | 8083 | H2 | Rania Kachroud |
| `payment-service` | MS4 | 8084 | MySQL | Malek Knani |
| `review-service` | MS6 | 8086 | H2 | Ezdin Jlidi |
| `notification-service` | MS7 | 8087 | H2 | Yassmine Gragba |
| `tracking-service` | MS5 (technologie avancée) | 8085 | MongoDB | Groupe |
| `api-gateway` | Infrastructure | 8080 | – | Groupe |
| `eureka-server` | Infrastructure | 8761 | – | Groupe |
| `config-server` | Infrastructure | 8888 | – | Groupe |
| `config-repo` | Fichiers de configuration | – | – | Chacun pour son MS |

Ordre de démarrage : Config Server → Eureka → microservices → API Gateway.
