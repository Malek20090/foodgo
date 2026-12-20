import { createRemoteJWKSet, jwtVerify } from 'jose';
import type { AuthenticatedUser } from './authenticated-user.js';

// Realm Keycloak "foodgo" (même issuer que les autres services)
const ISSUER = process.env.KEYCLOAK_ISSUER ?? 'http://localhost:8180/realms/foodgo';

// Clés publiques de Keycloak, téléchargées une fois puis gardées en cache
const JWKS = createRemoteJWKSet(new URL(`${ISSUER}/protocol/openid-connect/certs`));

/**
 * Vérifie un token Keycloak (signature, expiration, issuer)
 * et renvoie l'utilisateur : sub + rôles du realm (realm_access.roles).
 * Lève une erreur si le token est faux ou expiré.
 */
export async function verifyToken(token: string): Promise<AuthenticatedUser> {
  const { payload } = await jwtVerify(token, JWKS, { issuer: ISSUER });
  const realmAccess = payload.realm_access as { roles?: string[] } | undefined;
  if (!payload.sub) throw new Error('Token sans "sub"');
  return { sub: payload.sub, roles: realmAccess?.roles ?? [], token };
}
