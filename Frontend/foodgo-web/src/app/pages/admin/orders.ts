import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { OrderApi } from '../../api/order.api';
import { RestaurantApi } from '../../api/restaurant.api';
import { Order, OrderStatus } from '../../api/models';
import { ToastService } from '../../core/toast.service';
import { dt, hhmm } from '../../core/format';
import { IconComponent } from '../../shared/icon';
import { ORDER_STATUS } from '../../shared/status';

/** Transitions autorisées (les mêmes que dans OrderService côté back). */
const NEXT: Record<OrderStatus, OrderStatus[]> = {
  CREATED: ['PAID', 'CANCELLED'], PAID: ['ACCEPTED', 'CANCELLED'], ACCEPTED: ['PREPARING', 'CANCELLED'],
  PREPARING: ['READY'], READY: ['PICKED_UP'], PICKED_UP: ['DELIVERED'], DELIVERED: [], CANCELLED: [],
};

/** Page 15 – Admin : toutes les commandes (GET /api/orders, réel). */
@Component({
  selector: 'app-admin-orders',
  imports: [FormsModule, RouterLink, IconComponent],
  template: `
    <div class="page">
      <div class="spread">
        <div><h1>Commandes</h1><p class="muted small">{{ orders().length }} commandes · données réelles d'order-service</p></div>
        <div class="row">
          <input class="input" [ngModel]="search()" (ngModelChange)="search.set($event)" placeholder="N° de commande ou plat…" aria-label="Rechercher" />
          <button class="icon-btn" type="button" (click)="load()" aria-label="Actualiser"><app-icon name="refresh" [size]="18" /></button>
        </div>
      </div>
      <div class="row">
        @for (f of filters; track f.key) {
          <button class="chip" type="button" [class.on]="filter() === f.key" (click)="filter.set(f.key)">{{ f.label }} · {{ countOf(f.key) }}</button>
        }
      </div>

      <div class="card table-wrap">
        <table class="table">
          <thead><tr><th>N°</th><th>Heure</th><th>Restaurant</th><th>Plats</th><th>Total</th><th>Statut</th><th>Changer</th></tr></thead>
          <tbody>
            @for (o of shown(); track o.id) {
              <tr>
                <td><a class="strong" [routerLink]="['/commandes', o.id]">#{{ o.id }}</a></td>
                <td class="muted">{{ hhmm(o.createdAt) }}</td>
                <td>{{ names()[o.restaurantId] ?? o.restaurantId }}</td>
                <td class="muted small">{{ items(o) }}</td>
                <td class="strong">{{ dt(o.totalAmount) }}</td>
                <td><span [class]="'badge ' + st[o.status].badge">{{ st[o.status].label }}</span></td>
                <td>
                  @if (next[o.status].length) {
                    <select class="input sm" (change)="change(o, $any($event.target).value); $any($event.target).value = ''" aria-label="Nouveau statut">
                      <option value="">—</option>
                      @for (n of next[o.status]; track n) { <option [value]="n">{{ st[n].label }}</option> }
                    </select>
                  }
                </td>
              </tr>
            } @empty {
              <tr><td colspan="7" class="muted">{{ loading() ? 'Chargement…' : error() ? 'order-service ne répond pas (port 8082).' : 'Aucune commande.' }}</td></tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
  styles: `
    .strong { font-weight: 700; }
    .input.sm { min-height: 34px; padding: 0 10px; font-size: 13px; }
  `,
})
export class AdminOrders {
  private readonly orderApi = inject(OrderApi);
  private readonly restaurantApi = inject(RestaurantApi);
  private readonly toast = inject(ToastService);
  protected readonly dt = dt;
  protected readonly hhmm = hhmm;
  protected readonly st = ORDER_STATUS;
  protected readonly next = NEXT;
  protected readonly filters = [
    { key: 'ALL', label: 'Toutes' }, { key: 'LIVE', label: 'En cours' }, { key: 'DELIVERED', label: 'Livrées' }, { key: 'CANCELLED', label: 'Annulées' },
  ];

  protected readonly orders = signal<Order[]>([]);
  protected readonly names = signal<Record<number, string | undefined>>({});
  protected readonly filter = signal('ALL');
  protected readonly loading = signal(true);
  protected readonly error = signal(false);
  protected readonly search = signal('');

  protected readonly shown = computed(() => {
    const q = this.search().toLowerCase().trim();
    return [...this.orders()]
      .filter((o) => this.match(o, this.filter()))
      .filter((o) => !q || String(o.id).includes(q) || this.items(o).toLowerCase().includes(q))
      .sort((a, b) => b.id - a.id);
  });

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    forkJoin([this.orderApi.all(), this.restaurantApi.names()]).subscribe({
      next: ([o, n]) => { this.orders.set(o); this.names.set(n); this.loading.set(false); this.error.set(false); },
      error: () => { this.loading.set(false); this.error.set(true); },
    });
  }

  protected countOf(key: string): number {
    return this.orders().filter((o) => this.match(o, key)).length;
  }

  private match(o: Order, key: string): boolean {
    if (key === 'ALL') return true;
    if (key === 'LIVE') return o.status !== 'DELIVERED' && o.status !== 'CANCELLED';
    return o.status === key;
  }

  protected items(o: Order): string {
    return o.items.map((i) => `${i.quantity} × ${i.dishName}`).join(', ');
  }

  protected change(o: Order, status: string): void {
    if (!status) return;
    this.orderApi.updateStatus(o.id, status as OrderStatus).subscribe({
      next: (u) => { this.orders.update((l) => l.map((x) => (x.id === o.id ? u : x))); this.toast.show(`#${o.id} → ${this.st[u.status].label}`); },
      error: (e) => this.toast.show(e.error?.detail ?? 'Changement refusé', 'error'),
    });
  }
}
