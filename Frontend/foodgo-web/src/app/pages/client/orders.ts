import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { OrderApi } from '../../api/order.api';
import { RestaurantApi } from '../../api/restaurant.api';
import { Order } from '../../api/models';
import { CartService } from '../../core/cart.service';
import { ToastService } from '../../core/toast.service';
import { dt } from '../../core/format';
import { IconComponent } from '../../shared/icon';
import { ORDER_STATUS, isActive } from '../../shared/status';

/** Page 4 – Mes commandes (GET /api/orders/me, réel). */
@Component({
  selector: 'app-orders',
  imports: [RouterLink, IconComponent],
  template: `
    <div class="page">
      <div class="spread">
        <div><h1>Mes commandes</h1><p class="muted">{{ orders().length }} commande{{ orders().length > 1 ? 's' : '' }} au total</p></div>
        <div class="row">
          @for (f of filters; track f) {
            <button class="chip" type="button" [class.on]="filter() === f" (click)="filter.set(f)">{{ f }}</button>
          }
        </div>
      </div>

      @if (loading()) {
        @for (i of [1, 2, 3]; track i) { <div class="skel" style="height: 96px; border-radius: 22px"></div> }
      } @else if (error()) {
        <div class="card empty"><h3>order-service ne répond pas</h3><p class="muted">Vérifie qu'il tourne sur le port 8082.</p>
          <button class="btn" type="button" (click)="load()"><app-icon name="refresh" [size]="16" /> Réessayer</button></div>
      } @else {
        @for (o of shown(); track o.id) {
          <article class="card order fade-in">
            <div class="num"><span class="kicker">Commande</span><strong class="display">#{{ o.id }}</strong></div>
            <div class="grow stack" style="gap: 4px">
              <div class="row"><h3>{{ names()[o.restaurantId] ?? 'Restaurant ' + o.restaurantId }}</h3>
                <span [class]="'badge ' + status[o.status].badge">{{ status[o.status].label }}</span></div>
              <span class="muted small">{{ itemsText(o) }}</span>
              <span class="muted small">{{ date(o.createdAt) }}</span>
            </div>
            <strong class="display total">{{ dt(o.totalAmount) }}</strong>
            <div class="row">
              @if (o.status === 'CREATED' || o.status === 'PAID') {
                <button class="btn sm ghost" type="button" (click)="cancel(o)">Annuler</button>
              }
              @if (active(o)) {
                <a class="btn sm" [routerLink]="['/commandes', o.id]">Suivre <app-icon name="arrow" [size]="14" /></a>
              } @else if (o.status === 'DELIVERED') {
                <button class="btn sm peach" type="button" (click)="reorder(o)"><app-icon name="refresh" [size]="14" /> Recommander</button>
                <a class="btn sm ghost" [routerLink]="['/commandes', o.id]">Noter</a>
              }
            </div>
          </article>
        } @empty {
          <div class="card empty"><h3>Aucune commande ici</h3><p class="muted">Ta prochaine pizza est à deux clics.</p><a class="btn" routerLink="/">Commander</a></div>
        }
      }
    </div>
  `,
  styles: `
    .order { display: flex; align-items: center; gap: 20px; flex-wrap: wrap; }
    .num { display: flex; flex-direction: column; gap: 2px; width: 92px; height: 72px; border-radius: 16px; background: var(--peach); color: var(--peach-ink); align-items: center; justify-content: center; }
    .num strong { font-size: 20px; }
    .total { font-size: 20px; }
  `,
})
export class Orders {
  private readonly orderApi = inject(OrderApi);
  private readonly restaurantApi = inject(RestaurantApi);
  private readonly cart = inject(CartService);
  private readonly toast = inject(ToastService);
  protected readonly dt = dt;
  protected readonly status = ORDER_STATUS;
  protected readonly active = (o: Order) => isActive(o.status);

  protected readonly filters = ['Toutes', 'En cours', 'Terminées'];
  protected readonly filter = signal('Toutes');
  protected readonly orders = signal<Order[]>([]);
  protected readonly names = signal<Record<number, string | undefined>>({});
  protected readonly loading = signal(true);
  protected readonly error = signal(false);

  protected readonly shown = computed(() => {
    const list = [...this.orders()].sort((a, b) => b.id - a.id);
    if (this.filter() === 'En cours') return list.filter((o) => isActive(o.status));
    if (this.filter() === 'Terminées') return list.filter((o) => !isActive(o.status));
    return list;
  });

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(false);
    forkJoin([this.orderApi.mine(), this.restaurantApi.names()]).subscribe({
      next: ([orders, names]) => { this.orders.set(orders); this.names.set(names); this.loading.set(false); },
      error: () => { this.error.set(true); this.loading.set(false); },
    });
  }

  protected itemsText(o: Order): string {
    return o.items.map((i) => `${i.quantity} × ${i.dishName}`).join(' · ');
  }

  protected date(iso: string): string {
    return new Date(iso).toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  }

  protected cancel(o: Order): void {
    this.orderApi.cancel(o.id).subscribe({
      next: (updated) => { this.orders.update((l) => l.map((x) => (x.id === o.id ? updated : x))); this.toast.show(`Commande #${o.id} annulée`, 'info'); },
      error: (e) => this.toast.show(e.error?.detail ?? 'Annulation impossible', 'error'),
    });
  }

  /** Remet les plats de la commande dans le panier. */
  protected reorder(o: Order): void {
    this.restaurantApi.dishes(o.restaurantId).subscribe((dishes) => {
      for (const item of o.items) {
        const dish = dishes.find((d) => d.id === item.dishId && d.available);
        for (let i = 0; dish && i < item.quantity; i++) this.cart.add(dish, this.names()[o.restaurantId] ?? '');
      }
      this.toast.show('Plats remis dans le panier');
    });
  }
}
