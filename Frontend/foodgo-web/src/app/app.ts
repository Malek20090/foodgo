import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth.service';
import { ThemeService } from './core/theme.service';
import { CartService } from './core/cart.service';
import { ToastService } from './core/toast.service';
import { NotificationApi } from './api/notification.api';
import { AppNotification } from './api/models';
import { IconComponent } from './shared/icon';

interface NavLink { label: string; path: string; exact?: boolean; }

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, IconComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly auth = inject(AuthService);
  protected readonly theme = inject(ThemeService);
  protected readonly cart = inject(CartService);
  protected readonly toast = inject(ToastService);
  private readonly notifApi = inject(NotificationApi);

  protected readonly notifOpen = signal(false);
  protected readonly notifs = signal<AppNotification[]>([]);
  protected readonly unread = computed(() => this.notifs().filter((n) => !n.read).length);

  /** Le menu change selon le rôle (idée : un header par profil). */
  /** Le menu change selon le rôle : chaque profil a ses pages. */
  protected readonly links = computed<NavLink[]>(() => {
    switch (this.auth.mainRole()) {
      case 'RESTAURANT_OWNER':
        return [
          { label: 'Commandes', path: '/resto', exact: true },
          { label: 'Mes plats', path: '/resto/plats' },
          { label: 'Mon restaurant', path: '/resto/profil' },
        ];
      case 'COURIER':
        return [
          { label: 'Mes livraisons', path: '/livreur', exact: true },
          { label: 'Mes gains', path: '/livreur/gains' },
        ];
      case 'ADMIN':
        return [
          { label: 'Dashboard', path: '/admin', exact: true },
          { label: 'Commandes', path: '/admin/commandes' },
          { label: 'Restaurants', path: '/admin/restaurants' },
          { label: 'Livreurs', path: '/admin/livreurs' },
          { label: 'Réclamations', path: '/admin/reclamations' },
          { label: 'Recrutement', path: '/admin/recrutement' },
          { label: 'Avis', path: '/admin/avis' },
        ];
      case 'CLIENT':
        return [
          { label: 'Restaurants', path: '/', exact: true },
          { label: 'Mes commandes', path: '/commandes' },
          { label: 'Support', path: '/support' },
        ];
      default:
        return [
          { label: 'Restaurants', path: '/', exact: true },
          { label: 'Rejoindre FoodGo', path: '/rejoindre' },
        ];
    }
  });

  protected readonly badge = computed(() => {
    switch (this.auth.mainRole()) {
      case 'RESTAURANT_OWNER': return 'resto';
      case 'COURIER': return 'livreur';
      case 'ADMIN': return 'admin';
      default: return '';
    }
  });

  protected toggleNotifs(): void {
    const open = !this.notifOpen();
    this.notifOpen.set(open);
    if (open) this.notifApi.mine().subscribe((n) => this.notifs.set(n));
  }

  protected readAll(): void {
    this.notifApi.readAll().subscribe(() => this.notifs.update((ns) => ns.map((n) => ({ ...n, read: true }))));
  }

  constructor() {
    this.notifApi.mine().subscribe((n) => this.notifs.set(n));
  }
}
