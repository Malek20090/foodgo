// L'utilisateur connecté (rempli plus tard par Keycloak)
export interface AuthenticatedUser {
  sub: string; // identifiant unique de l'utilisateur
  roles: string[]; // ex. ['CLIENT'] ou ['ADMIN']
}
