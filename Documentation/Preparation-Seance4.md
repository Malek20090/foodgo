# Préparation de la séance 4 – FoodGo

## Répartition de l'oral (≈ 2 min chacun)

| Qui | Slides (plan de l'enseignant, 29 slides) |
|---|---|
| Hanin Saidi | 3–7 : introduction, problématique, étude de l'existant, critique de l'existant, solution proposée |
| Mohamed Malek Tebbini | 8–12 : besoins fonctionnels et non fonctionnels, répartition des microservices et des tâches |
| Malek Knani | 13–15 et 28 : Git, planning, risques, conclusion et perspectives |
| Rania Kachroud | 16–18 : diagramme de cas d'utilisation, diagramme de classes, technologies utilisées |
| Ezdin Jlidi | 19–24 : architecture logique, contrats d'API, communication, scénario de commande |
| Yassmine Gragba | 25–27 : architecture physique, maquettes |

En plus, **chacun présente son microservice en 30 secondes** : ce qu'il gère, ses entités, 3-4 endpoints et avec qui il communique (voir le `README.md` de son dossier dans `Backend/`).

## Questions probables et réponses courtes

**Pourquoi des microservices plutôt qu'un monolithe ?**
Chaque domaine (catalogue, commandes, paiement…) est indépendant : un bug dans le paiement ne fait pas tomber le catalogue, on déploie un service sans toucher aux autres, on peut multiplier seulement order-service aux heures de pointe, et les 6 membres travaillent en parallèle.

**Pourquoi une base de données par microservice ?**
Chaque service est seul maître de ses données : aucun autre service ne lit sa base directement. S'il a besoin d'une donnée d'un autre, il la demande par API (Feign) ou la reçoit par événement (RabbitMQ). Ça évite le couplage.

**Pourquoi MongoDB pour le tracking-service ?**
Il stocke beaucoup d'événements de formes différentes (statuts, positions GPS) : un schéma flexible en documents convient mieux qu'un schéma SQL fixe. MongoDB offre aussi l'index géospatial `2dsphere` pour les positions et les agrégations pour les statistiques.

**Synchrone ou asynchrone : quand utiliser chacun ?**
Synchrone (OpenFeign) quand on a besoin de la réponse tout de suite : order-service doit connaître le prix des plats pour calculer le total. Asynchrone (RabbitMQ) pour réagir à un fait accompli sans coupler les services : quand le paiement est fait, payment-service publie `payment.completed` sans savoir qui l'écoute (order, delivery, tracking).

**Que se passe-t-il si un microservice tombe ?**
Les autres continuent : on peut toujours consulter les menus si payment-service est arrêté. Les messages RabbitMQ restent dans des queues durables et sont traités au redémarrage. Pour les appels Feign, on renvoie une erreur claire au client (et on peut ajouter un fallback / circuit breaker).

**Que veut dire idempotent ?**
Une opération est idempotente si l'exécuter plusieurs fois donne le même résultat qu'une seule fois. Si `payment.completed` arrive deux fois, delivery-service vérifie qu'une livraison existe déjà pour cette commande et ignore le doublon : un seul livreur est envoyé.

**Comment la sécurité fonctionne-t-elle ?**
L'utilisateur se connecte sur Keycloak depuis Angular et reçoit un token JWT avec son rôle (CLIENT, RESTAURANT_OWNER, COURIER, ADMIN). Chaque requête passe par la Gateway avec ce token ; la Gateway et chaque microservice le vérifient et contrôlent le rôle.

**Pourquoi pas de microservice « utilisateurs » ?**
Keycloak gère déjà les comptes, les mots de passe et les rôles. Les microservices identifient l'utilisateur par l'identifiant (`sub`) contenu dans le token.

**À quoi servent Eureka et le Config Server ?**
Eureka : chaque service s'y enregistre, et la Gateway / Feign trouvent les autres services par leur nom (`lb://order-service`) au lieu d'une adresse fixe. Config Server : toute la configuration est centralisée dans `config-repo/`.

**Pourquoi 7 microservices ?**
L'équipe a 6 membres : un microservice individuel chacun (le cours note chacun sur sa propre contribution), plus le microservice commun en technologie avancée (MongoDB) demandé par le sujet.

**À quoi sert notification-service ?**
Il écoute les événements RabbitMQ (commande payée, livreur en route, commande livrée…) et crée une notification pour la bonne personne. Les autres services n'ont pas à savoir qu'il existe : c'est l'intérêt de l'asynchrone. Les événements contiennent déjà les identifiants utiles (client, restaurant, livreur), donc il n'appelle aucun autre service.

**Pourquoi un nouveau projet alors que Glovo existe ?**
FoodGo est un projet pédagogique : l'objectif est de concevoir une architecture microservices complète. Le besoin est réel (Glovo est en forte croissance en Tunisie, alors que Jumia Food a fermé faute de rentabilité) ; nous reprenons les bonnes pratiques du marché et mettons l'accent sur la transparence : affectation automatique, notifications à chaque étape, avis sur le restaurant et le livreur.
