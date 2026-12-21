# Obtenir un token Keycloak de TEST pour Swagger / Postman (environnement local uniquement).
# Comptes de test du realm foodgo (infra/keycloak/foodgo-realm.json) : mot de passe = login.
#
# Utilisation (depuis Backend/reclamation-service) :
#   ./scripts/get-token.ps1 client1     -> token CLIENT
#   ./scripts/get-token.ps1 admin1      -> token ADMIN
# Le token est affiché et copié dans le presse-papiers : le coller dans Swagger > Authorize.

param(
  [string]$User = 'client1',
  [string]$Password = $User,
  [string]$Keycloak = 'http://localhost:8180'
)

$response = Invoke-RestMethod -Method Post `
  -Uri "$Keycloak/realms/foodgo/protocol/openid-connect/token" `
  -ContentType 'application/x-www-form-urlencoded' `
  -Body @{ grant_type = 'password'; client_id = 'foodgo-frontend'; username = $User; password = $Password }

$response.access_token | Set-Clipboard
Write-Host "Token de $User copie dans le presse-papiers (valable $($response.expires_in) s)." -ForegroundColor Green
Write-Host $response.access_token
