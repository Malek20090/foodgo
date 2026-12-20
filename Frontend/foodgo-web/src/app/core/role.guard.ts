import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import Keycloak from 'keycloak-js';
import { AuthService, Role } from './auth.service';

/**
 * Protège une route par rôle.
 * Pas connecté → login Keycloak. Mauvais rôle → renvoyé vers sa propre page d'accueil.
 */
export function roleGuard(...allowed: Role[]): CanActivateFn {
  return (_route, state) => {
    const keycloak = inject(Keycloak);
    const auth = inject(AuthService);
    const router = inject(Router);

    if (!keycloak.authenticated) {
      auth.login(state.url);
      return false;
    }
    if (allowed.length === 0 || allowed.some((r) => auth.hasRole(r))) {
      return true;
    }
    return router.parseUrl(auth.homeFor(auth.mainRole()));
  };
}

/** Sur l'accueil client : un restaurateur, un livreur ou un admin est envoyé vers son espace. */
export const homeRedirectGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const role = auth.mainRole();
  return role && role !== 'CLIENT' ? router.parseUrl(auth.homeFor(role)) : true;
};
