import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { EMPTY, catchError, exhaustMap, filter, timer } from 'rxjs';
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
  private readonly router = inject(Router);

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
    if (open) this.loadNotifs().subscribe((n) => this.showNotifs(n));
  }

  protected readAll(): void {
    this.notifApi.readAll().subscribe(() => this.notifs.update((ns) => ns.map((n) => ({ ...n, read: true }))));
  }

  /** Clic : marquer comme lue et ouvrir la page concernée. */
  protected open(n: AppNotification): void {
    this.read(n);
    if (!n.targetId) return;   // annonce : pas de page à ouvrir
    this.notifOpen.set(false);
    switch (this.auth.mainRole()) {
      case 'RESTAURANT_OWNER': this.router.navigate(['/resto']); break;
      case 'COURIER': this.router.navigate(['/livreur']); break;
      case 'ADMIN':
        if (n.type === 'RECLAMATION') this.router.navigate(['/admin/reclamations'], { queryParams: { reclamation: n.targetId } });
        break;
      case 'CLIENT':
        if (n.type === 'RECLAMATION') this.router.navigate(['/support'], { queryParams: { reclamation: n.targetId } });
        else this.router.navigate(['/commandes', n.targetId]);
    }
  }

  private read(n: AppNotification): void {
    if (n.read) return;
    this.notifApi.read(n.id).subscribe(() =>
      this.notifs.update((ns) => ns.map((x) => (x.id === n.id ? { ...x, read: true } : x))));
  }

  /** Date de la notification la plus récente déjà affichée (null = premier chargement). */
  private lastSeen: number | null = null;

  constructor() {
    // Cloche : relue toutes les 10 s quand on est connecté
    timer(0, 10000).pipe(
      filter(() => this.auth.loggedIn()),
      exhaustMap(() => this.loadNotifs()),
      takeUntilDestroyed(),
    ).subscribe((n) => this.showNotifs(n));
  }

  /** Si notification-service est éteint, on garde la liste actuelle : le reste du site marche. */
  private loadNotifs() {
    return this.notifApi.mine().pipe(catchError(() => EMPTY));
  }

  /** Affiche la liste, et un petit message pour une notification qui vient d'arriver. */
  private showNotifs(list: AppNotification[]): void {
    this.notifs.set(list);   // les plus récentes d'abord
    const latest = list.length ? Date.parse(list[0].createdAt) : 0;
    if (this.lastSeen !== null && latest > this.lastSeen && !list[0].read) {
      this.toast.show(list[0].title, 'info', 4000);
    }
    this.lastSeen = Math.max(this.lastSeen ?? 0, latest);
  }
}
