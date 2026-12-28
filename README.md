# FoodGo 🛵 – Plateforme de livraison de repas en microservices

[![CI](https://github.com/Malek20090/foodgo/actions/workflows/ci.yml/badge.svg?branch=develop)](https://github.com/Malek20090/foodgo/actions/workflows/ci.yml)

Mini-projet **MT-41 · Applications Web Distribuées** – ESPRIT, année universitaire 2026-2027.

FoodGo met en relation **clients**, **restaurants** et **livreurs** : consultation des menus, commande, paiement, affectation automatique d'un livreur, suivi de la livraison en temps réel, notifications et avis.

Équipe de **6 étudiants** : 6 microservices individuels + 2 microservices communs (paiement et notifications) + l'infrastructure partagée. Le suivi (tracking, MongoDB) est intégré à `delivery-service`.

![Architecture globale](Documentation/Diagrams/01-architecture-globale.png)

## Équipe

Classe **4SSA3** · Encadrant : **Omar Aloui**

| Membre | GitHub | Microservice individuel | Tâches communes |
|---|---|---|---|
| Hanin Saidi | [@han7722](https://github.com/han7722) | MS1 `restaurant-service` (H2) | API Gateway, pages catalogue |
| Mohamed Malek Tebbini | [@Malek20090](https://github.com/Malek20090) | MS2 `order-service` (H2) | OpenFeign, Dockerfiles de l'infra, pages commandes |
| Rania Kachroud | [@Raniakar](https://github.com/Raniakar) | MS3 `delivery-service` + tracking (H2 + MongoDB) | RabbitMQ, Eureka, Config Server, pages livreur |
| Malek Knani | [@Malekknani287](https://github.com/Malekknani287) | MS5 `reclamation-service` + chat | Keycloak, page paiement |
| Ezdin Jlidi | [@ezedinejlidi03](https://github.com/ezedinejlidi03) | MS4 `review-service` (H2) | Structure Angular, pages avis |
| Yassmine Gragba | [@yasmine-w-pixel](https://github.com/yasmine-w-pixel) | MS6 `recrutement-service` | Docker Compose, notifications dans Angular |
| Groupe | – | MS7 `payment-service` (MySQL) · MS8 `notification-service` (H2) | Front-end Angular, intégration |

## Stack technique

Spring Boot 4 · Spring Cloud Gateway · Eureka · Spring Cloud Config · OpenFeign · RabbitMQ · Keycloak · H2 / MySQL / MongoDB · Swagger (springdoc) · Angular 18 · Docker Compose

## Structure du dépôt

```
foodgo/
├── Backend/
│   ├── config-server/        Configuration centralisée (:8888)
│   ├── eureka-server/        Registre des services (:8761)
│   ├── api-gateway/          Point d'entrée unique (:8080)
│   ├── config-repo/          Fichiers .yml servis par le Config Server
│   ├── restaurant-service/   MS1 (:8081, H2)
│   ├── order-service/        MS2 (:8082, H2)
│   ├── delivery-service/     MS3 (:8083, H2 + MongoDB pour le tracking)
│   ├── review-service/       MS4 (:8086, H2)
│   ├── reclamation-service/  MS5 (:8088) – réclamations + chat
│   ├── recrutement-service/  MS6 (:8089)
│   ├── payment-service/      MS7 commun (:8084, MySQL)
│   └── notification-service/ MS8 commun (:8087, H2)
├── Frontend/
│   ├── foodgo-web/           Application Angular (:4200)
│   └── maquettes/            5 maquettes HTML/CSS (+ captures PNG)
├── Documentation/
│   ├── Conception.md         Dossier de conception complet (contrats d'API inclus)
│   ├── Presentation/         Présentation de la séance 4
│   └── Diagrams/             Architecture, cas d'utilisation, classes, séquence, états
├── scripts/
│   └── setup-github.sh       Labels, milestones, issues et tableau GitHub
└── README.md
```

## Documentation

- [Dossier de conception](Documentation/Conception.md) – acteurs, besoins, découpage, **contrats d'API**, communication, planning, risques
- [Diagrammes](Documentation/Diagrams/) – [architecture globale](Documentation/Diagrams/01-architecture-globale.png) · [cas d'utilisation](Documentation/Diagrams/02-cas-utilisation.png) · [classes](Documentation/Diagrams/03-diagramme-classes.png) · [séquence commande](Documentation/Diagrams/04-sequence-commande.png) · [états commande](Documentation/Diagrams/05-etats-commande.png)
- [Présentation séance 4](Documentation/Presentation/) · [Maquettes HTML](Frontend/maquettes/) · [Préparation de l'oral et questions](Documentation/Preparation-Seance4.md)

## Communication entre microservices

| Type | Échange |
|---|---|
| Synchrone (OpenFeign) | order → restaurant (prix, dispo) · payment → order (montant) · delivery → restaurant (adresse) · review → delivery (livraison effectuée) |
| Asynchrone (RabbitMQ `foodgo.events`) | `order.created` · `payment.completed` / `payment.failed` · `order.status.changed` · `delivery.status.changed` · `review.created` |

## Lancement (à partir de la séance 9)

```bash
docker compose up -d --build
```

| Service | URL |
|---|---|
| Front-end | http://localhost:4200 |
| API Gateway | http://localhost:8080 |
| Eureka | http://localhost:8761 |
| Keycloak | http://localhost:8180 |
| RabbitMQ | http://localhost:15672 |

## Organisation

- Gestion de projet : **GitHub Projects** (Kanban, une issue par tâche, un milestone par séance) — créé automatiquement par [`scripts/setup-github.sh`](scripts/README.md)
- Branches : `main` (stable) ← `develop` (intégration) ← `feature/<service>-<fonctionnalité>`
- Voir [CONTRIBUTING.md](CONTRIBUTING.md) pour les règles de commit et de Pull Request

## Avancement

- [x] S1–S3 · Cadrage et conception
- [x] S4 · **Validation de la conception**
- [ ] S5 · Les 8 microservices de base + Eureka + Config Server + API Gateway
- [ ] S6 · Communication synchrone (OpenFeign)
- [ ] S7 · Communication asynchrone (RabbitMQ) + tracking MongoDB
- [ ] S8 · Sécurité Keycloak
- [ ] S9 · Dockerisation
- [ ] S10 · Démo et soutenance
