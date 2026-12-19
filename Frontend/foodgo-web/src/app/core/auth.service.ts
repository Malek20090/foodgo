import { Injectable, computed, effect, inject, signal } from '@angular/core';
import Keycloak from 'keycloak-js';
import { KEYCLOAK_EVENT_SIGNAL, KeycloakEventType } from 'keycloak-angular';

export type Role = 'CLIENT' | 'RESTAURANT_OWNER' | 'COURIER' | 'ADMIN';

/** Infos sur l'utilisateur connecté (lues dans le token Keycloak). */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly keycloak = inject(Keycloak);
  private readonly event = inject(KEYCLOAK_EVENT_SIGNAL);

  private readonly ready = signal(0);

  constructor() {
    effect(() => {
      const e = this.event();
      if (e.type === KeycloakEventType.Ready || e.type === KeycloakEventType.AuthSuccess
        || e.type === KeycloakEventType.AuthLogout || e.type === KeycloakEventType.AuthRefreshSuccess) {
        this.ready.update((n) => n + 1);
      }
    });
  }

  readonly loggedIn = computed(() => (this.ready(), !!this.keycloak.authenticated));
  readonly username = computed(() => (this.ready(), (this.keycloak.tokenParsed?.['preferred_username'] as string) ?? ''));
  readonly roles = computed<string[]>(() => (this.ready(), this.keycloak.tokenParsed?.['realm_access']?.roles ?? []));

  hasRole(role: Role): boolean {
    return this.roles().includes(role);
  }

  login(): void {
    this.keycloak.login();
  }

  logout(): void {
    this.keycloak.logout({ redirectUri: window.location.origin });
  }
}
