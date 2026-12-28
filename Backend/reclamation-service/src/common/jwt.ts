import { createRemoteJWKSet, jwtVerify } from 'jose';
import type { AuthenticatedUser } from './authenticated-user.js';
import { getString } from '../config/settings.js';

// Realm Keycloak "foodgo" : même issuer-uri que les services Spring (config-repo/application.yml)
let issuer: string | undefined;
let jwks: ReturnType<typeof createRemoteJWKSet> | undefined;

// Préparé au 1er appel (la config est alors chargée), puis gardé en cache
function keycloak() {
  if (!issuer || !jwks) {
    issuer = getString('spring.security.oauth2.resourceserver.jwt.issuer-uri', 'http://localhost:8180/realms/foodgo');
    // Clés publiques de Keycloak, téléchargées une fois puis gardées en cache.
    // Dans Docker, l'issuer du token reste http://localhost:8180/... (vu par le navigateur)
    // mais le conteneur doit joindre Keycloak par son nom : KEYCLOAK_JWKS_URL=http://keycloak:8080/.../certs
    const jwksUrl = process.env.KEYCLOAK_JWKS_URL ?? `${issuer}/protocol/openid-connect/certs`;
    jwks = createRemoteJWKSet(new URL(jwksUrl));
  }
  return { issuer, jwks };
}

/**
 * Vérifie un token Keycloak (signature, expiration, issuer)
 * et renvoie l'utilisateur : sub + rôles du realm (realm_access.roles).
 * Lève une erreur si le token est faux ou expiré.
 */
export async function verifyToken(token: string): Promise<AuthenticatedUser> {
  const kc = keycloak();
  const { payload } = await jwtVerify(token, kc.jwks, { issuer: kc.issuer });
  const realmAccess = payload.realm_access as { roles?: string[] } | undefined;
  if (!payload.sub) throw new Error('Token sans "sub"');
  return { sub: payload.sub, roles: realmAccess?.roles ?? [], token };
}
