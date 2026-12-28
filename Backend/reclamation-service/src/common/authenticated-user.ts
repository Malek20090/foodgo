// L'utilisateur connecté (rempli par JwtAuthGuard à partir du token Keycloak)
export interface AuthenticatedUser {
  sub: string; // identifiant unique de l'utilisateur
  roles: string[]; // ex. ['CLIENT'] ou ['ADMIN']
  token: string; // le JWT brut, transmis tel quel aux autres services (ex. order-service)
}
