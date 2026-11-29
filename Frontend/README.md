# Frontend – FoodGo Web (Angular)

Application cliente Angular 18 qui consomme **uniquement** l'API Gateway (`http://localhost:8080`). Réalisée par le groupe.

- Authentification : `keycloak-angular` (realm `foodgo`, client public `foodgo-web`, PKCE)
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

Le projet Angular sera généré dans `foodgo-web/` (`ng new foodgo-web`) après validation de la conception.

## Maquettes
Cinq maquettes statiques dans `maquettes/` (ouvrir les fichiers `.html` dans un navigateur ; captures dans `maquettes/png/`).
