import { Component, inject } from '@angular/core';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-home',
  template: `
    <section class="hero">
      <h1>Bienvenue sur <span class="brand">Food<b>Go</b></span></h1>
      @if (auth.loggedIn()) {
        <p class="muted">Connecté en tant que <strong>{{ auth.username() }}</strong> — rôles : {{ auth.roles().join(', ') }}</p>
      } @else {
        <p class="muted">Connectez-vous pour commander.</p>
        <button class="btn" (click)="auth.login()">Se connecter</button>
      }
    </section>
  `,
  styles: `
    .hero { padding: 48px 0; display: grid; gap: 16px; }
    h1 { font-size: 32px; }
    .brand b { color: var(--orange); }
  `,
})
export class Home {
  protected readonly auth = inject(AuthService);
}
