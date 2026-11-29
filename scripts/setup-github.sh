#!/usr/bin/env bash
# =============================================================================
#  FoodGo – Initialisation du suivi de projet sur GitHub
#  Crée : labels, milestones (S4 → S10), issues assignées à chaque membre,
#         et (optionnel) un tableau GitHub Projects.
#
#  Prérequis : GitHub CLI (https://cli.github.com) + `gh auth login`
#  Windows   : lancer depuis Git Bash.
#
#  Utilisation (depuis la racine du dépôt) :
#     bash scripts/setup-github.sh            # crée tout
#     DRY_RUN=1 bash scripts/setup-github.sh  # affiche sans rien créer
# =============================================================================
set -uo pipefail

# ----------------------------------------------------------------------------
# 1) À MODIFIER : pseudos GitHub des membres (pas les noms complets)
# ----------------------------------------------------------------------------
M1="han7722"   # MS1 restaurant-service + API Gateway
M2="Malek20090"   # MS2 order-service      + OpenFeign, Dockerfiles infra
M3="Raniakar"   # MS3 delivery-service   + RabbitMQ, Eureka, Config Server
M4="Malekknani287"   # MS4 payment-service    + Keycloak
M5="ezedinejlidi03"   # MS6 review-service     + projet Angular
M6="yasmine-w-pixel"   # MS7 notification-service + Docker Compose

# Créer aussi un tableau GitHub Projects ? (1 = oui, 0 = non)
# Nécessite une fois : gh auth refresh -s project
CREATE_PROJECT="${CREATE_PROJECT:-1}"
DRY_RUN="${DRY_RUN:-0}"

run() {
  if [ "$DRY_RUN" = "1" ]; then printf '  [dry-run] %s\n' "$*"; return 0; fi
  "$@"
}

if [ "$DRY_RUN" != "1" ]; then
  command -v gh >/dev/null || { echo "❌ GitHub CLI (gh) introuvable : https://cli.github.com"; exit 1; }
  gh auth status >/dev/null 2>&1 || { echo "❌ Lance d'abord : gh auth login"; exit 1; }
  REPO="$(gh repo view --json nameWithOwner -q .nameWithOwner 2>/dev/null)" \
    || { echo "❌ Lance le script depuis le dossier du dépôt (avec un remote GitHub)."; exit 1; }
  OWNER="${REPO%%/*}"
else
  REPO="owner/foodgo"; OWNER="owner"
fi
echo "📦 Dépôt : $REPO"

# ----------------------------------------------------------------------------
# 2) Labels
# ----------------------------------------------------------------------------
echo; echo "🏷️  Labels"
label() { run gh label create "$1" --color "$2" --description "$3" --force >/dev/null && echo "  ✓ $1"; }
label "restaurant"  "B3121B" "MS1 restaurant-service"
label "order"       "1F5FD1" "MS2 order-service"
label "delivery"    "0E8A16" "MS3 delivery-service"
label "payment"     "5319E7" "MS4 payment-service"
label "review"      "C46A00" "MS6 review-service"
label "notification" "6F42C1" "MS7 notification-service"
label "tracking"    "D93F0B" "MS5 tracking-service (MongoDB, groupe)"
label "infra"       "3A3A3A" "Gateway, Eureka, Config Server, RabbitMQ, Keycloak"
label "frontend"    "0075CA" "Application Angular"
label "docker"      "1D76DB" "Dockerfile et docker-compose"
label "docs"        "BFD4F2" "Documentation, README, présentation"
label "groupe"      "FBCA04" "Travail commun du groupe"

# ----------------------------------------------------------------------------
# 3) Milestones (une par séance)
# ----------------------------------------------------------------------------
echo; echo "🎯 Milestones"
milestone() {
  if [ "$DRY_RUN" = "1" ]; then echo "  [dry-run] milestone $1"; return; fi
  if gh api "repos/$REPO/milestones?state=all&per_page=100" -q '.[].title' | grep -Fxq "$1"; then
    echo "  = $1 (existe déjà)"
  else
    gh api "repos/$REPO/milestones" -f title="$1" -f description="$2" >/dev/null && echo "  ✓ $1"
  fi
}
milestone "S4 – Validation de la conception" "Jalon 1 : présentation de la conception"
milestone "S5 – Microservices de base et API Gateway" "CRUD + Swagger + Eureka + Config Server + Gateway"
milestone "S6 – Communication synchrone" "Appels OpenFeign entre microservices"
milestone "S7 – Communication asynchrone" "RabbitMQ + MS5 tracking-service (MongoDB)"
milestone "S8 – Sécurité Keycloak" "Realm, rôles, resource servers, front"
milestone "S9 – Dockerisation" "Dockerfile par service + docker-compose global"
milestone "S10 – Démo et soutenance" "Jalon 2"

# ----------------------------------------------------------------------------
# 4) Projet GitHub (optionnel)
# ----------------------------------------------------------------------------
PROJECT_NUM=""
if [ "$CREATE_PROJECT" = "1" ] && [ "$DRY_RUN" != "1" ]; then
  echo; echo "📋 Tableau GitHub Projects"
  PROJECT_NUM="$(gh project list --owner "$OWNER" --format json -q '.projects[] | select(.title=="FoodGo") | .number' 2>/dev/null | head -n1)"
  if [ -z "$PROJECT_NUM" ]; then
    PROJECT_NUM="$(gh project create --owner "$OWNER" --title "FoodGo" --format json -q .number 2>/dev/null)" \
      && echo "  ✓ Projet « FoodGo » créé (n° $PROJECT_NUM)" \
      || { echo "  ⚠️  Impossible de créer le projet. Lance : gh auth refresh -s project  puis relance le script."; PROJECT_NUM=""; }
  else
    echo "  = Projet « FoodGo » existe déjà (n° $PROJECT_NUM)"
  fi
fi

# ----------------------------------------------------------------------------
# 5) Issues
# ----------------------------------------------------------------------------
echo; echo "📝 Issues"
EXISTING=""
[ "$DRY_RUN" != "1" ] && EXISTING="$(gh issue list --state all --limit 500 --json title -q '.[].title')"

# issue "<milestone>" "<assigné ou vide>" "<labels séparés par ,>" "<titre>" "<description>"
issue() {
  local ms="$1" who="$2" labels="$3" title="$4" body="$5" url
  if printf '%s\n' "$EXISTING" | grep -Fxq "$title"; then echo "  = $title"; return; fi
  if [ "$DRY_RUN" = "1" ]; then printf '  [dry-run] %-9s %-16s %s\n' "${ms%% *}" "${who:-(groupe)}" "$title"; return; fi
  local args=(issue create --title "$title" --body "$body" --label "$labels" --milestone "$ms")
  if [ -n "$who" ]; then
    url="$(gh "${args[@]}" --assignee "$who" 2>/dev/null)" \
      || { url="$(gh "${args[@]}")" && echo "  ⚠️  $who n'a pas pu être assigné (invitation acceptée ?)"; }
  else
    url="$(gh "${args[@]}")"
  fi
  [ -n "$url" ] && echo "  ✓ $title"
  if [ -n "$PROJECT_NUM" ] && [ -n "$url" ]; then
    gh project item-add "$PROJECT_NUM" --owner "$OWNER" --url "$url" >/dev/null 2>&1 || true
  fi
}

DONE="

**Terminé quand :** le code est mergé dans \`develop\` via une Pull Request relue par un autre membre."

S4="S4 – Validation de la conception"
issue "$S4" ""    "docs,groupe" "S4 – Finaliser et exporter la présentation (PDF)" "Compléter les noms, exporter en PDF dans \`Documentation/Presentation/\`, déposer les liens sur Blackboard."
issue "$S4" "$M1" "docs,restaurant" "S4 – Préparer l'oral de restaurant-service" "Responsabilités, entités, endpoints, communication (voir \`Backend/restaurant-service/README.md\`)."
issue "$S4" "$M2" "docs,order"      "S4 – Préparer l'oral de order-service" "Responsabilités, cycle de vie de la commande, appels Feign, événements."
issue "$S4" "$M3" "docs,delivery"   "S4 – Préparer l'oral de delivery-service" "Responsabilités, affectation automatique du livreur, événements."
issue "$S4" "$M4" "docs,payment"    "S4 – Préparer l'oral de payment-service" "Responsabilités, paiement simulé, MySQL, événements payment.*."
issue "$S4" "$M5" "docs,review"     "S4 – Préparer l'oral de review-service" "Responsabilités, règle « un avis par commande livrée », Feign vers delivery, review.created."
issue "$S4" "$M6" "docs,notification" "S4 – Préparer l'oral de notification-service" "Responsabilités, événements consommés, Feign vers order."

S5="S5 – Microservices de base et API Gateway"
issue "$S5" "$M3" "infra" "S5 – Créer le Config Server" "Spring Cloud Config, profil \`native\` sur \`Backend/config-repo\`, port 8888.$DONE"
issue "$S5" "$M3" "infra" "S5 – Créer le serveur Eureka" "Port 8761, dashboard accessible.$DONE"
issue "$S5" "$M1" "infra" "S5 – Créer l'API Gateway et les routes" "Spring Cloud Gateway :8080, routes \`lb://\` vers les 7 services, CORS pour \`http://localhost:4200\`.$DONE"
issue "$S5" "$M1" "restaurant" "S5 – restaurant-service : entités, CRUD, Swagger" "Restaurant, Category, Dish · H2 · enregistré dans Eureka · config dans config-repo.$DONE"
issue "$S5" "$M2" "order"      "S5 – order-service : entités, CRUD, Swagger" "Order, OrderLine, OrderStatus · H2 · Eureka · Config Server.$DONE"
issue "$S5" "$M3" "delivery"   "S5 – delivery-service : entités, CRUD, Swagger" "Courier, Delivery · H2 · Eureka · Config Server.$DONE"
issue "$S5" "$M4" "payment"    "S5 – payment-service : entités, CRUD, Swagger (MySQL)" "Payment, Refund · MySQL \`foodgo_payment\` · Eureka · Config Server.$DONE"
issue "$S5" "$M5" "review"     "S5 – review-service : entités, CRUD, Swagger" "Review · H2 · Eureka · Config Server.$DONE"
issue "$S5" "$M6" "notification" "S5 – notification-service : entités, CRUD, Swagger" "Notification, NotificationPreference · H2 · Eureka · Config Server.$DONE"
issue "$S5" "$M6" "docker"     "S5 – docker-compose des outils (RabbitMQ, MySQL, MongoDB, Keycloak)" "Pour que tout le monde ait le même environnement local dès maintenant.$DONE"
issue "$S5" "$M5" "frontend"   "S5 – Initialiser le projet Angular" "\`ng new foodgo-web\` dans \`Frontend/\`, Angular Material, routing, un module par domaine, service HTTP vers la Gateway.$DONE"

S6="S6 – Communication synchrone"
issue "$S6" "$M1" "restaurant" "S6 – restaurant-service : exposer /api/dishes/batch" "Endpoint interne utilisé par order-service (prix + disponibilité).$DONE"
issue "$S6" "$M2" "order"      "S6 – order-service → restaurant-service (Feign)" "Vérifier les plats et calculer le total à la création de commande. Gérer l'erreur si le service ne répond pas.$DONE"
issue "$S6" "$M4" "payment"    "S6 – payment-service → order-service (Feign)" "Récupérer le montant via \`/api/orders/{id}/summary\`.$DONE"
issue "$S6" "$M3" "delivery"   "S6 – delivery-service → restaurant-service (Feign)" "Récupérer l'adresse de retrait.$DONE"
issue "$S6" "$M5" "review"     "S6 – review-service → delivery-service (Feign)" "Vérifier que la commande est livrée et récupérer le livreur avant d'accepter un avis.$DONE"
issue "$S6" "$M6" "notification" "S6 – notification-service : endpoints de lecture et préférences" "Pagination, compteur de non lues, préférences par utilisateur.$DONE"
issue "$S6" ""    "frontend,groupe" "S6 – Pages front : catalogue, menu, panier, commande" "Consommer les API via la Gateway.$DONE"

S7="S7 – Communication asynchrone"
issue "$S7" "$M3" "infra"      "S7 – RabbitMQ : exchange foodgo.events et queues" "Exchange topic, queues durables par service, format des messages défini dans \`Documentation/Conception.md\`.$DONE"
issue "$S7" "$M2" "order"      "S7 – order-service : publier et consommer les événements" "Publie order.created, order.status.changed · consomme payment.completed/failed, delivery.status.changed.$DONE"
issue "$S7" "$M4" "payment"    "S7 – payment-service : publier payment.completed / failed" "$DONE"
issue "$S7" "$M3" "delivery"   "S7 – delivery-service : affectation auto + delivery.status.changed" "Consomme payment.completed → crée la livraison et affecte un livreur disponible (traitement idempotent).$DONE"
issue "$S7" "$M5" "review"     "S7 – review-service : publier review.created" "$DONE"
issue "$S7" "$M6" "notification" "S7 – notification-service : consommer les événements" "order.created, payment.*, order.status.changed, delivery.status.changed → notifications (idempotent).$DONE"
issue "$S7" "$M1" "restaurant" "S7 – restaurant-service : consommer review.created" "Mettre à jour averageRating et reviewCount.$DONE"
issue "$S7" ""    "tracking,groupe" "S7 – tracking-service (MongoDB) : consommer les événements" "Documents TrackingEvent, chronologie par commande.$DONE"
issue "$S7" ""    "tracking,groupe" "S7 – tracking-service : positions GPS et statistiques" "CourierPosition (index 2dsphere), /api/tracking/stats (agrégations).$DONE"

S8="S8 – Sécurité Keycloak"
issue "$S8" "$M4" "infra"      "S8 – Keycloak : realm foodgo, rôles, client foodgo-web" "Exporter le realm en JSON dans le dépôt (pas de secret).$DONE"
issue "$S8" "$M1" "infra"      "S8 – Sécuriser l'API Gateway (JWT)" "OAuth2 resource server sur la Gateway.$DONE"
issue "$S8" "$M1" "restaurant" "S8 – Sécuriser restaurant-service par rôle" "$DONE"
issue "$S8" "$M2" "order"      "S8 – Sécuriser order-service par rôle" "$DONE"
issue "$S8" "$M3" "delivery"   "S8 – Sécuriser delivery-service par rôle" "$DONE"
issue "$S8" "$M4" "payment"    "S8 – Sécuriser payment-service par rôle" "$DONE"
issue "$S8" "$M5" "review"     "S8 – Sécuriser review-service par rôle" "$DONE"
issue "$S8" "$M6" "notification" "S8 – Sécuriser notification-service" "$DONE"
issue "$S8" "$M4" "frontend"   "S8 – Connexion Keycloak dans Angular" "keycloak-angular, guards par rôle, intercepteur Bearer.$DONE"

S9="S9 – Dockerisation"
for pair in "$M1:restaurant" "$M2:order" "$M3:delivery" "$M4:payment" "$M5:review" "$M6:notification"; do
  issue "$S9" "${pair%%:*}" "docker,${pair##*:}" "S9 – Dockerfile de ${pair##*:}-service" "Image multi-stage, variables d'environnement pour Eureka, Config, RabbitMQ.$DONE"
done
issue "$S9" "$M2" "docker,infra" "S9 – Dockerfiles Config Server, Eureka, Gateway" "$DONE"
issue "$S9" "$M6" "docker"       "S9 – docker-compose global (tout démarre en une commande)" "Ordre de démarrage avec healthchecks, front compris.$DONE"
issue "$S9" ""    "frontend,groupe" "S9 – Finaliser le front (suivi carte, avis, admin)" "$DONE"
issue "$S9" "$M6" "frontend,notification" "S9 – Cloche de notifications dans Angular" "Compteur de non lues, liste, marquer comme lu.$DONE"

S10="S10 – Démo et soutenance"
issue "$S10" "" "docs,groupe" "S10 – README final (lancement + description des API)" "$DONE"
issue "$S10" "" "docs,groupe" "S10 – Scénario de démo complet et répétition" "Commande → paiement → livraison → suivi → avis. Chaque membre présente son microservice."

echo; echo "✅ Terminé."
[ -n "$PROJECT_NUM" ] && echo "   Tableau : https://github.com/users/$OWNER/projects/$PROJECT_NUM (ou /orgs/$OWNER/projects/$PROJECT_NUM)"
echo "   Issues  : https://github.com/$REPO/issues"
