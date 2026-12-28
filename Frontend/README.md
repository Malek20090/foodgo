# Frontend – FoodGo Web (Angular)

Application cliente **Angular 21** (standalone, signals) dans `foodgo-web/`. Elle consomme l'API Gateway (`http://localhost:8080`) ; en attendant la Gateway, un proxy de dev (`proxy.conf.json`) envoie `/api/orders` vers order-service (`:8082`). Réalisée par le groupe.

- Authentification : `keycloak-angular` 21 + `keycloak-js` 26 (realm `foodgo`, client public `foodgo-frontend`, PKCE). Le token est ajouté automatiquement aux requêtes `/api/**`.
- UI : Angular Material · carte de suivi : Leaflet

## Modules prévus
| Module | Rôle | Pages |
|---|---|---|
| `catalog` | public / CLIENT | liste des restaurants, menu |
| `cart-orders` | CLIENT | panier, commande, historique, paiement |
| `tracking` | CLIENT | suivi de commande (chronologie + carte) |
| `reviews` | CLIENT / public | noter une commande, avis d'un restaurant |
| `notifications` | tous | cloche avec compteur, liste des notifications, préférences |
| `restaurant-admin` | RESTAURANT_OWNER | mon restaurant, plats, commandes reçues |
| `courier` | COURIER | disponibilité, mes livraisons, statut |
| `admin` | ADMIN | validation restaurants, livreurs, statistiques, modération des avis |

## Lancer le front
```bash
cd Frontend/foodgo-web
npm install
ng serve        # http://localhost:4200 (Keycloak doit tourner sur :8180)
```
Comptes de test : client1, resto1, livreur1, admin1 (mot de passe = login).

## Ajouter ses pages
Chaque membre crée ses pages dans `src/app/pages/<module>/` et ajoute ses routes dans `src/app/app.routes.ts` (branche `feature/front-<module>`, puis PR vers `develop`). Pour appeler son service, ajouter son préfixe dans `proxy.conf.json` (ex. `/api/restaurants` → `http://localhost:8081`).

## Maquettes
Cinq maquettes statiques dans `maquettes/` (ouvrir les fichiers `.html` dans un navigateur ; captures dans `maquettes/png/`).
