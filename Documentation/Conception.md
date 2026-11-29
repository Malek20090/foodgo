# FoodGo – Dossier de conception

> Mini-projet MT-41 · Applications Web Distribuées · ESPRIT 2026-2027
> Document présenté en **séance 4 (Jalon 1 – validation de la conception)**.

---

## 1. Idée et problématique

**FoodGo** est une plateforme de livraison de repas qui met en relation des **clients**, des **restaurants** et des **livreurs**.

**Problématique.** Dans beaucoup de villes tunisiennes, la commande de repas passe encore par le téléphone ou par des pages Facebook : pas de menu à jour, pas de paiement en ligne, aucune visibilité sur l'avancement de la commande, et des livreurs affectés « à la main ». Une seule application monolithique supporterait mal les pics (midi, soir, week-end) qui touchent surtout la prise de commande et le suivi.

**Pourquoi des microservices ?** Chaque domaine (catalogue, commandes, livraisons, paiements, avis, notifications, suivi) évolue et monte en charge indépendamment. Le suivi en temps réel produit un gros volume d'événements peu structurés : il justifie une base NoSQL (MongoDB) séparée.

### Étude de l'existant

| Solution | Points forts | Limites |
|---|---|---|
| Commande informelle (téléphone, Facebook, WhatsApp) | Simple, sans commission | Menus pas à jour, pas de paiement en ligne, aucun suivi |
| **Glovo** (leader en Tunisie) | Référence du marché ; selon son DG, la Tunisie a été son marché à la plus forte croissance en 2024, avec des frais client autour de 7–8 % du repas | Plateforme généraliste (courses, boutiques…), commissions pour les restaurants |
| **Kool Delivery** (Yassir) | Acteur maghrébin, restaurants locaux | Note de 2,6/5 sur l'App Store, téléchargements en baisse |
| **Jumia Food** | Lancé en 2019 | Arrêt de la livraison de repas fin 2023 dans 7 pays dont la Tunisie, activité jamais rentable |

**Positionnement de FoodGo** : reprendre le modèle éprouvé (catalogue, paiement en ligne, suivi du livreur) et mettre l'accent sur la transparence — affectation automatique du livreur, notifications à chaque étape, avis sur le restaurant *et* le livreur — avec une architecture microservices qui monte en charge. FoodGo reste un projet pédagogique.

Sources : L'Économiste Maghrébin (entretien avec le DG de Glovo Tunisie, 2025) · App Store (Kool Delivery) · Webdo et Tuniscope, décembre 2023 (Jumia Food).

---

## 2. Acteurs

| Acteur | Rôle Keycloak | Description |
|---|---|---|
| Client | `CLIENT` | Consulte les restaurants, commande, paie, suit sa livraison, reçoit des notifications, laisse un avis |
| Restaurateur | `RESTAURANT_OWNER` | Gère son restaurant, son menu et les commandes reçues |
| Livreur | `COURIER` | Se déclare disponible, prend en charge et livre les commandes |
| Administrateur | `ADMIN` | Valide les restaurants, gère les livreurs, modère les avis, consulte les statistiques |

Les comptes, mots de passe et rôles sont gérés **uniquement par Keycloak** (realm `foodgo`). Les microservices identifient l'utilisateur grâce au `sub` du token JWT : il n'y a donc pas de microservice « utilisateurs ».

---

## 3. Besoins fonctionnels (principales fonctionnalités)

**Client**
- Parcourir les restaurants (filtre par catégorie / ville) et consulter les menus
- Passer une commande (panier de plats d'un même restaurant)
- Payer la commande (carte simulée ou paiement à la livraison)
- Suivre l'état de la commande et la position du livreur
- Consulter l'historique de ses commandes, annuler une commande non encore préparée
- Noter et commenter le restaurant et le livreur après une commande livrée
- Recevoir et consulter ses notifications (commande acceptée, livreur en route, commande livrée…)

**Restaurateur**
- Créer / modifier son restaurant, ses catégories et ses plats
- Rendre un plat disponible / indisponible
- Voir les commandes reçues et changer leur statut (acceptée, en préparation, prête)
- Être notifié d'une nouvelle commande payée

**Livreur**
- Se déclarer disponible / indisponible
- Voir les livraisons qui lui sont affectées
- Mettre à jour le statut (récupérée, en route, livrée) et envoyer sa position
- Être notifié d'une nouvelle livraison affectée

**Administrateur**
- Valider / suspendre un restaurant
- Gérer les livreurs, rembourser un paiement
- Modérer les avis (masquer un avis abusif)
- Consulter les statistiques (commandes par jour, temps moyen de livraison)

**Besoins non fonctionnels**
- **Sécurité** : Keycloak, tokens JWT, accès par rôle sur la Gateway et chaque microservice
- **Scalabilité** : plusieurs instances d'un service aux heures de pointe, réparties via Eureka (`lb://`)
- **Résilience** : un service en panne n'arrête pas les autres ; queues RabbitMQ durables ; circuit breaker (Resilience4j) sur les appels OpenFeign
- **Performance** : une base par service, traitements longs en asynchrone
- **Maintenabilité** : une responsabilité par service, API documentées (Swagger), configuration centralisée (Config Server)
- **Portabilité** : tout est conteneurisé, `docker compose up` lance la plateforme complète

### Solution proposée
FoodGo couvre tout le parcours : **choisir** (menus à jour) → **commander et payer** → **livreur affecté automatiquement** → **suivre en temps réel** → **noter** le restaurant et le livreur. Trois axes : transparence (suivi + notifications), automatisation (affectation du livreur), évolutivité (microservices).

---

## 4. Découpage en microservices

Équipe de **6 étudiants** : 6 microservices individuels (MS1 à MS4, MS6 et MS7) + 1 microservice commun en technologie avancée (MS5) + l'infrastructure partagée.

| # | Microservice | Port | Base | Responsable | Responsabilités |
|---|---|---|---|---|---|
| MS1 | `restaurant-service` | 8081 | H2 | Hanin Saidi | Restaurants, catégories, plats, disponibilité, note moyenne |
| MS2 | `order-service` | 8082 | H2 | Mohamed Malek Tebbini | Commandes, lignes de commande, cycle de vie de la commande |
| MS3 | `delivery-service` | 8083 | H2 | Rania Kachroud | Livreurs, livraisons, affectation automatique |
| MS4 | `payment-service` | 8084 | MySQL | Malek Knani | Paiements, remboursements |
| MS6 | `review-service` | 8086 | H2 | Ezdin Jlidi | Avis et notes sur les restaurants et les livreurs |
| MS7 | `notification-service` | 8087 | H2 | Yassmine Gragba | Notifications des utilisateurs, préférences de notification |
| MS5 | `tracking-service` | 8085 | MongoDB | Groupe (technologie avancée) | Historique des statuts, positions GPS, statistiques |

**Infrastructure commune (groupe)**

| Composant | Port | Rôle |
|---|---|---|
| `api-gateway` (Spring Cloud Gateway) | 8080 | Point d'entrée unique, routage `lb://`, validation JWT |
| `eureka-server` | 8761 | Registre et découverte des services |
| `config-server` (Spring Cloud Config) | 8888 | Configuration centralisée (`config-repo/`) |
| Keycloak | 8180 | Authentification, rôles, tokens (realm `foodgo`) |
| RabbitMQ | 5672 / 15672 | Bus d'événements (communication asynchrone) |
| MySQL | 3306 | Base du `payment-service` |
| MongoDB | 27017 | Base du `tracking-service` |
| Frontend Angular | 4200 | Application cliente |

### Modèle de données par microservice

**MS1 – restaurant-service (H2)**
- `Restaurant` (id, name, description, address, city, phone, ownerId, status `PENDING|ACTIVE|SUSPENDED`, openingHours, imageUrl, averageRating, reviewCount)
- `Category` (id, name, restaurant)
- `Dish` (id, name, description, price, available, imageUrl, category)

**MS2 – order-service (H2)**
- `Order` (id, customerId, restaurantId, deliveryAddress, totalAmount, status, createdAt, updatedAt)
- `OrderLine` (id, dishId, dishName, unitPrice, quantity, order)
- `OrderStatus` : `CREATED → PAID → ACCEPTED → PREPARING → READY → PICKED_UP → DELIVERED`, ou `CANCELLED`

**MS3 – delivery-service (H2)**
- `Courier` (id, keycloakId, fullName, phone, vehicleType, available)
- `Delivery` (id, orderId, courier, pickupAddress, deliveryAddress, status `PENDING|ASSIGNED|PICKED_UP|ON_THE_WAY|DELIVERED`, assignedAt, deliveredAt)

**MS4 – payment-service (MySQL)**
- `Payment` (id, orderId, customerId, amount, method `CARD|CASH`, status `PENDING|COMPLETED|FAILED|REFUNDED`, transactionRef, paidAt)
- `Refund` (id, payment, amount, reason, createdAt)

**MS6 – review-service (H2)**
- `Review` (id, orderId, customerId, restaurantId, courierId, restaurantRating 1-5, courierRating 1-5, comment, visible, createdAt) — un seul avis par commande

**MS7 – notification-service (H2)**
- `Notification` (id, recipientId, recipientRole, type, title, message, orderId, read, createdAt)
- `NotificationPreference` (id, userId, emailEnabled, pushEnabled)

**MS5 – tracking-service (MongoDB)**
- Document `tracking_events` : `{ orderId, type, status, actor, timestamp, payload }`
- Document `courier_positions` : `{ courierId, orderId, location: { lat, lng }, timestamp }` (index géospatial `2dsphere`)

### Architecture physique (déploiement)
Un conteneur Docker par composant, sur un même hôte, dans le réseau interne `foodgo-net` (docker-compose) :
- **Exposés** : frontend `:4200`, api-gateway `:8080`, keycloak `:8180`
- **Infrastructure** : eureka `:8761`, config-server `:8888`, rabbitmq `:5672` / `:15672`
- **Microservices** : restaurant `:8081`, order `:8082`, delivery `:8083`, payment `:8084`, tracking `:8085`, review `:8086`, notification `:8087`
- **Bases** : mysql `:3306`, mongodb `:27017`, H2 embarquée dans 5 services

---

## 5. Contrats d'API (principaux endpoints)

Tous les appels passent par la Gateway : `http://localhost:8080`. Chaque service expose sa doc Swagger sur `/swagger-ui.html`.

### MS1 – restaurant-service  (`/api/restaurants/**`, `/api/dishes/**`)

| Méthode | Endpoint | Rôle | Description |
|---|---|---|---|
| GET | `/api/restaurants?city=&category=` | public | Liste des restaurants actifs (filtres) |
| GET | `/api/restaurants/{id}` | public | Détail d'un restaurant |
| POST | `/api/restaurants` | RESTAURANT_OWNER | Créer un restaurant (statut PENDING) |
| PUT | `/api/restaurants/{id}` | RESTAURANT_OWNER | Modifier son restaurant |
| PATCH | `/api/restaurants/{id}/status` | ADMIN | Valider / suspendre |
| DELETE | `/api/restaurants/{id}` | ADMIN | Supprimer |
| GET | `/api/restaurants/{id}/dishes` | public | Menu du restaurant |
| POST | `/api/restaurants/{id}/dishes` | RESTAURANT_OWNER | Ajouter un plat |
| PUT | `/api/dishes/{id}` | RESTAURANT_OWNER | Modifier un plat |
| PATCH | `/api/dishes/{id}/availability` | RESTAURANT_OWNER | Disponible / indisponible |
| GET | `/api/dishes/batch?ids=1,2,3` | interne | Prix et disponibilité (appelé par order-service) |

### MS2 – order-service  (`/api/orders/**`)

| Méthode | Endpoint | Rôle | Description |
|---|---|---|---|
| POST | `/api/orders` | CLIENT | Créer une commande → vérifie les plats (OpenFeign → MS1), calcule le total |
| GET | `/api/orders/{id}` | CLIENT, OWNER, ADMIN | Détail d'une commande |
| GET | `/api/orders/me` | CLIENT | Historique du client connecté |
| GET | `/api/orders/restaurant/{restaurantId}?status=` | RESTAURANT_OWNER | Commandes reçues par un restaurant |
| PATCH | `/api/orders/{id}/status` | RESTAURANT_OWNER | ACCEPTED / PREPARING / READY |
| PATCH | `/api/orders/{id}/cancel` | CLIENT | Annuler (seulement si CREATED ou PAID) |
| GET | `/api/orders/{id}/summary` | interne | Montant et client (appelé par payment-service) |

### MS3 – delivery-service  (`/api/couriers/**`, `/api/deliveries/**`)

| Méthode | Endpoint | Rôle | Description |
|---|---|---|---|
| GET | `/api/couriers` | ADMIN | Liste des livreurs |
| POST | `/api/couriers` | ADMIN | Ajouter un livreur |
| PATCH | `/api/couriers/me/availability` | COURIER | Disponible / indisponible |
| GET | `/api/deliveries/me` | COURIER | Mes livraisons |
| GET | `/api/deliveries/order/{orderId}` | CLIENT, interne | Livraison d'une commande (appelé aussi par review-service) |
| PATCH | `/api/deliveries/{id}/assign` | ADMIN | Affectation manuelle d'un livreur |
| PATCH | `/api/deliveries/{id}/status` | COURIER | PICKED_UP / ON_THE_WAY / DELIVERED |

### MS4 – payment-service  (`/api/payments/**`)

| Méthode | Endpoint | Rôle | Description |
|---|---|---|---|
| POST | `/api/payments` | CLIENT | Payer une commande → récupère le montant (OpenFeign → MS2) |
| GET | `/api/payments/{id}` | CLIENT, ADMIN | Détail d'un paiement |
| GET | `/api/payments/order/{orderId}` | CLIENT, ADMIN | Paiement d'une commande |
| GET | `/api/payments/me` | CLIENT | Historique de mes paiements |
| POST | `/api/payments/{id}/refund` | ADMIN | Rembourser (commande annulée) |

### MS6 – review-service  (`/api/reviews/**`)

| Méthode | Endpoint | Rôle | Description |
|---|---|---|---|
| POST | `/api/reviews` | CLIENT | Noter une commande livrée → vérifie la livraison (OpenFeign → MS3) |
| GET | `/api/reviews/restaurant/{restaurantId}` | public | Avis d'un restaurant (paginés) |
| GET | `/api/reviews/restaurant/{restaurantId}/summary` | public | Note moyenne et nombre d'avis |
| GET | `/api/reviews/courier/{courierId}` | ADMIN, COURIER | Avis sur un livreur |
| GET | `/api/reviews/me` | CLIENT | Mes avis |
| PUT | `/api/reviews/{id}` | CLIENT | Modifier son avis |
| PATCH | `/api/reviews/{id}/visibility` | ADMIN | Masquer / afficher (modération) |

### MS7 – notification-service  (`/api/notifications/**`)

| Méthode | Endpoint | Rôle | Description |
|---|---|---|---|
| GET | `/api/notifications/me?unread=` | connecté | Mes notifications (paginées, filtre non lues) |
| GET | `/api/notifications/me/count` | connecté | Nombre de notifications non lues |
| PATCH | `/api/notifications/{id}/read` | connecté | Marquer comme lue |
| PATCH | `/api/notifications/me/read-all` | connecté | Tout marquer comme lu |
| DELETE | `/api/notifications/{id}` | connecté | Supprimer une notification |
| GET | `/api/notifications/me/preferences` | connecté | Mes préférences |
| PUT | `/api/notifications/me/preferences` | connecté | Modifier mes préférences |
| POST | `/api/notifications` | ADMIN | Envoyer une annonce (ex. promotion, maintenance) |

### MS5 – tracking-service  (`/api/tracking/**`)

| Méthode | Endpoint | Rôle | Description |
|---|---|---|---|
| GET | `/api/tracking/order/{orderId}` | CLIENT, ADMIN | Chronologie complète de la commande |
| GET | `/api/tracking/order/{orderId}/position` | CLIENT | Dernière position du livreur |
| POST | `/api/tracking/positions` | COURIER | Envoyer sa position GPS |
| GET | `/api/tracking/stats?from=&to=` | ADMIN | Commandes par jour, temps moyen de livraison (agrégation MongoDB) |

---

## 6. Communication entre microservices

### Synchrone – OpenFeign (via Eureka, `lb://`)
| Appelant | Appelé | Pourquoi |
|---|---|---|
| order-service | restaurant-service `GET /api/dishes/batch` | Vérifier que les plats existent, sont disponibles, et récupérer les prix |
| payment-service | order-service `GET /api/orders/{id}/summary` | Récupérer le montant exact à payer |
| delivery-service | restaurant-service `GET /api/restaurants/{id}` | Récupérer l'adresse de retrait |
| review-service | delivery-service `GET /api/deliveries/order/{orderId}` | Vérifier que la commande est livrée et récupérer le livreur |

### Asynchrone – RabbitMQ (exchange `foodgo.events`, type *topic*)
| Événement (routing key) | Publié par | Consommé par | Effet |
|---|---|---|---|
| `order.created` | order-service | tracking-service, notification-service | Début de la chronologie |
| `payment.completed` | payment-service | order-service, delivery-service, tracking-service, notification-service | Commande → PAID, création de la livraison et affectation d'un livreur disponible |
| `payment.failed` | payment-service | order-service, tracking-service, notification-service | Commande reste CREATED, client notifié |
| `order.status.changed` | order-service | tracking-service, delivery-service, notification-service | Quand READY, le livreur peut récupérer |
| `delivery.status.changed` | delivery-service | order-service, tracking-service, notification-service | Commande → PICKED_UP / DELIVERED |
| `review.created` | review-service | restaurant-service, tracking-service | Mise à jour de la note moyenne du restaurant |

notification-service transforme chaque événement reçu en notification pour la bonne personne (client, restaurateur ou livreur) : chaque événement transporte `orderId`, `customerId` et `restaurantId`, il n'a donc besoin d'appeler aucun autre service.

Les queues sont durables et chaque consommateur est **idempotent** : un message reçu deux fois (même `orderId` et même statut) n'est traité qu'une fois.

---

## 7. Sécurité (Keycloak)

- Realm `foodgo`, client public `foodgo-web` (Angular, Authorization Code + PKCE)
- Rôles realm : `CLIENT`, `RESTAURANT_OWNER`, `COURIER`, `ADMIN`
- La Gateway et chaque microservice sont des *Resource Servers* OAuth2 qui valident le JWT
- Les endpoints marqués « interne » ne sont pas routés par la Gateway (appels Feign uniquement)

---

## 8. Technologies

| Couche | Technologie |
|---|---|
| Microservices | Java 17, Spring Boot 3, Spring Data JPA / Spring Data MongoDB, Lombok, MapStruct |
| Infrastructure | Spring Cloud Gateway, Eureka, Spring Cloud Config, OpenFeign |
| Asynchrone | RabbitMQ (Spring AMQP) |
| Sécurité | Keycloak, Spring Security OAuth2 Resource Server |
| Bases | H2 (MS1-MS3, MS6, MS7), MySQL 8 (MS4), MongoDB 7 (MS5) |
| Documentation API | springdoc-openapi (Swagger UI) |
| Front-end | Angular 18, Angular Material, keycloak-angular, Leaflet (carte de suivi) |
| Conteneurisation | Docker, Docker Compose |
| Gestion de projet | GitHub (dépôt public) + GitHub Projects (tableau Kanban) |

---

## 9. Répartition des tâches

| Membre | Microservice individuel | Tâches communes |
|---|---|---|
| Hanin Saidi | MS1 `restaurant-service` | API Gateway + routage, pages Angular catalogue/menu |
| Mohamed Malek Tebbini | MS2 `order-service` | Communication OpenFeign, Dockerfiles de l'infra, pages panier/commandes |
| Rania Kachroud | MS3 `delivery-service` | RabbitMQ (exchange, queues), Eureka + Config Server, pages livreur |
| Malek Knani | MS4 `payment-service` | Keycloak (realm, rôles, Gateway, front), page paiement |
| Ezdin Jlidi | MS6 `review-service` | Structure du projet Angular, pages avis |
| Yassmine Gragba | MS7 `notification-service` | Docker Compose, cloche de notifications dans Angular |
| Groupe | MS5 `tracking-service` (technologie avancée) | Front-end (auth, suivi carte), README, intégration finale |

Chaque membre est responsable de : son code, sa base, son Swagger, son enregistrement Eureka et son fichier de configuration dans `config-repo/`.

---

## 10. Organisation Git et outil de gestion de projet

**Dépôt** : GitHub public `foodgo`.

**Branches**
- `main` : version stable, protégée (merge uniquement par Pull Request)
- `develop` : intégration continue de l'équipe
- `feature/<service>-<fonctionnalité>` : ex. `feature/order-create-order`, `feature/infra-gateway`

**Règles**
- Une Pull Request vers `develop` par fonctionnalité, relue par au moins 1 autre membre
- Commits réguliers et explicites (convention *Conventional Commits*) : `feat(order): create order with Feign check`
- Chaque membre ne commit que dans son dossier pour son MS → contribution visible et traçable
- Merge `develop → main` à la fin de chaque séance (tag `s5`, `s6`, …)

**Outil de gestion de projet** : GitHub Projects (Kanban : *Backlog / To do / In progress / Review / Done*), une issue par tâche, liée aux PR, avec un *milestone* par séance (créés par `scripts/setup-github.sh`).

---

## 11. Planning prévisionnel

| Séance | Objectif | Livrable |
|---|---|---|
| S1–S3 | Équipe, dépôt Git, sujet, découpage, contrats d'API | Conception, diagrammes |
| **S4** | **Jalon 1 – Validation de la conception** | Présentation + dépôt structuré |
| S5 | 6 MS de base (CRUD + Swagger + base) + Eureka + Config Server + API Gateway | Routes Gateway fonctionnelles |
| S6 | Communication synchrone OpenFeign | Création de commande et paiement de bout en bout |
| S7 | Communication asynchrone RabbitMQ + MS5 MongoDB | Chronologie de suivi alimentée par les événements |
| S8 | Sécurité Keycloak (Gateway + MS + Angular) | Connexion par rôle |
| S9 | Dockerisation + finalisation front | `docker compose up` lance tout |
| **S10** | **Jalon 2 – Démo et soutenance** | Démo complète, README final |

Le front Angular avance en parallèle à partir de S5 (une page par MS, en commençant avec des données mockées).

---

## 12. Principaux risques

| Risque | Impact | Mesure préventive |
|---|---|---|
| Configuration Keycloak difficile (Gateway + Angular) | Bloque l'authentification | Realm exporté en JSON dans le dépôt, mise en place dès S8 sur un seul MS puis généralisation |
| Incohérence des contrats entre MS | Appels Feign cassés | Contrats figés dans ce document, DTO partagés documentés, tests Swagger croisés |
| Conflits Git / intégration tardive | Retard à la démo | Merge dans `develop` à chaque séance, PR courtes |
| Événements RabbitMQ perdus ou dupliqués | Statuts incohérents | Queues durables, traitement idempotent (par `orderId` + statut) |
| Docker Compose trop lourd pour les PC | Démo lente | Limites mémoire, profils Compose, H2 en mémoire |
| Membre en retard sur son MS | Note individuelle et démo | Suivi hebdo sur GitHub Projects, entraide en binômes |

---

## 13. Maquettes

Cinq maquettes statiques HTML/CSS dans `Frontend/maquettes/` (captures dans `Frontend/maquettes/png/`) :
1. Accueil client (liste des restaurants) · 2. Menu et panier · 3. Suivi de commande · 4. Espace restaurateur · 5. Tableau de bord administrateur.

## 14. Perspectives

Application mobile · paiement en ligne réel · recommandations par IA · notifications push en temps réel (WebSocket) · fidélité et codes promo · pipeline CI/CD et déploiement Kubernetes.
