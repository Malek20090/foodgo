# Backend – Microservices FoodGo

| Dossier | Type | Port | Base | Responsable |
|---|---|---|---|---|
| `restaurant-service` | MS1 | 8081 | H2 | Hanin Saidi |
| `order-service` | MS2 | 8082 | H2 | Mohamed Malek Tebbini |
| `delivery-service` (+ tracking) | MS3 | 8083 | H2 + MongoDB | Rania Kachroud |
| `review-service` | MS4 | 8086 | H2 | Ezdin Jlidi |
| `reclamation-service` (+ chat) | MS5 | 8088 | À définir | Malek Knani |
| `recrutement-service` | MS6 | 8089 | À définir | Yassmine Gragba |
| `payment-service` | MS7 (commun) | 8084 | MySQL | Groupe |
| `notification-service` | MS8 (commun) | 8087 | H2 | Groupe |
| `api-gateway` | Infrastructure | 8080 | – | Groupe |
| `eureka-server` | Infrastructure | 8761 | – | Groupe |
| `config-server` | Infrastructure | 8888 | – | Groupe |
| `config-repo` | Fichiers de configuration | – | – | Chacun pour son MS |

Ordre de démarrage : Config Server → Eureka → microservices → API Gateway.
