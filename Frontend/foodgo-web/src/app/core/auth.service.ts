import { Injectable, computed, effect, inject, signal } from '@angular/core';
import Keycloak from 'keycloak-js';
import { KEYCLOAK_EVENT_SIGNAL, KeycloakEventType } from 'keycloak-angular';

export type Role = 'CLIENT' | 'RESTAURANT_OWNER' | 'COURIER' | 'ADMIN';

/** Infos sur l'utilisateur connecté (lues dans le token Keycloak). */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly keycloak = inject(Keycloak);
  private readonly event = inject(KEYCLOAK_EVENT_SIGNAL);
  private readonly tick = signal(0);

  constructor() {
    effect(() => {
      const e = this.event();
      if (
        e.type === KeycloakEventType.Ready ||
        e.type === KeycloakEventType.AuthSuccess ||
        e.type === KeycloakEventType.AuthLogout ||
        e.type === KeycloakEventType.AuthRefreshSuccess
      ) {
        this.tick.update((n) => n + 1);
      }
    });
  }

  readonly loggedIn = computed(() => (this.tick(), !!this.keycloak.authenticated));
  readonly username = computed(() => (this.tick(), (this.keycloak.tokenParsed?.['preferred_username'] as string) ?? ''));
  readonly roles = computed<string[]>(() => (this.tick(), this.keycloak.tokenParsed?.['realm_access']?.roles ?? []));
  readonly initials = computed(() => this.username().slice(0, 2).toUpperCase() || '?');

  /** Le rôle principal (un utilisateur FoodGo n'en a qu'un). */
  readonly mainRole = computed<Role | null>(() => {
    const r = this.roles();
    if (r.includes('ADMIN')) return 'ADMIN';
    if (r.includes('RESTAURANT_OWNER')) return 'RESTAURANT_OWNER';
    if (r.includes('COURIER')) return 'COURIER';
    if (r.includes('CLIENT')) return 'CLIENT';
    return null;
  });

  hasRole(role: Role): boolean {
    return this.roles().includes(role);
  }

  /** Page d'accueil de chaque rôle. */
  homeFor(role: Role | null): string {
    switch (role) {
      case 'RESTAURANT_OWNER': return '/resto';
      case 'COURIER': return '/livreur';
      case 'ADMIN': return '/admin';
      default: return '/';
    }
  }

  login(redirectPath = window.location.pathname): void {
    this.keycloak.login({ redirectUri: window.location.origin + redirectPath });
  }

  /** Inscription client : page « Créer un compte » de Keycloak (rôle CLIENT par défaut). */
  register(redirectPath = '/'): void {
    this.keycloak.register({ redirectUri: window.location.origin + redirectPath });
  }

  logout(): void {
    this.keycloak.logout({ redirectUri: window.location.origin });
  }
}
