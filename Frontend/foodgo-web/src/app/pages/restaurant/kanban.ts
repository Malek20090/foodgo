import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EMPTY, catchError, concat, last, switchMap, timer } from 'rxjs';
import { OrderApi } from '../../api/order.api';
import { RestaurantApi } from '../../api/restaurant.api';
import { Order, OrderStatus } from '../../api/models';
import { ToastService } from '../../core/toast.service';
import { dt } from '../../core/format';
import { IconComponent } from '../../shared/icon';

type ColumnId = 'new' | 'kitchen' | 'ready';
interface Column { id: ColumnId; title: string; statuses: OrderStatus[]; tone: string; }

const COLUMNS: Column[] = [
  { id: 'new', title: 'Nouvelles', statuses: ['CREATED', 'PAID'], tone: 'amber' },
  { id: 'kitchen', title: 'En cuisine', statuses: ['ACCEPTED', 'PREPARING'], tone: 'primary' },
  { id: 'ready', title: 'Prêtes', statuses: ['READY'], tone: 'peach' },
];

/** Statuts à envoyer pour amener une commande dans une colonne (order-service refuse les sauts d'étape). */
function stepsTo(from: OrderStatus, to: ColumnId): OrderStatus[] {
  if (to === 'kitchen' && from === 'PAID') return ['ACCEPTED'];
  if (to === 'ready' && from === 'PAID') return ['ACCEPTED', 'PREPARING', 'READY'];
  if (to === 'ready' && from === 'ACCEPTED') return ['PREPARING', 'READY'];
  if (to === 'ready' && from === 'PREPARING') return ['READY'];
  return [];
}

/**
 * Page 8 – Restaurateur : commandes en kanban (glisser-déposer ou boutons).
 * Données réelles : GET /api/orders/restaurant/{id} relu toutes les 10 s, PATCH /api/orders/{id}/status.
 */
@Component({
  selector: 'app-kanban',
  imports: [IconComponent],
  template: `
    <div class="page">
      <div class="spread">
        <div><h1>Service du {{ moment }}</h1><p class="muted small">Glisse une commande d'une colonne à l'autre, ou utilise le bouton.</p></div>
        <div class="row">
          <div class="card flat kpi"><span class="kicker">En cours</span><strong class="display">{{ inProgress() }}</strong></div>
          <div class="card peach flat kpi"><span class="kicker">Prêtes</span><strong class="display">{{ byColumn().ready.length }}</strong></div>
          <div class="card flat kpi"><span class="kicker">CA du jour</span><strong class="display">{{ dt(revenue()) }}</strong></div>
        </div>
      </div>

      @if (error()) {
        <div class="card empty"><h3>order-service ne répond pas</h3><p class="muted">Lance-le sur le port 8082 puis recharge.</p></div>
      }

      <div class="board">
        @for (c of columns; track c.id) {
          <section [class]="'col ' + c.tone" [class.over]="over() === c.id"
                   (dragover)="$event.preventDefault(); over.set(c.id)" (dragleave)="over.set(null)" (drop)="drop(c.id)">
            <header class="spread"><h3>{{ c.title }}</h3><span class="count">{{ byColumn()[c.id].length }}</span></header>
            @for (o of byColumn()[c.id]; track o.id) {
              <article class="card ticket fade-in" [attr.draggable]="o.status !== 'CREATED' && c.id !== 'ready'" (dragstart)="dragged = o"
                       [class.busy]="busyId() === o.id" [class.waiting]="o.status === 'CREATED'">
                <div class="spread"><strong class="display">#{{ o.id }}</strong><span class="badge grey">{{ ago(o.createdAt) }}</span></div>
                <span class="small">{{ itemsText(o) }}</span>
                <div class="spread">
                  <strong>{{ dt(o.totalAmount) }}</strong>
                  @switch (o.status) {
                    @case ('CREATED') { <span class="small muted">En attente du paiement</span> }
                    @case ('PAID') {
                      <div class="row" style="gap: 6px">
                        <button class="btn sm ghost" type="button" (click)="refuse(o)">Refuser</button>
                        <button class="btn sm" type="button" (click)="move(o, 'kitchen')">Accepter <app-icon name="arrow" [size]="14" /></button>
                      </div>
                    }
                    @case ('READY') { <span class="small ok">En attente du livreur</span> }
                    @default { <button class="btn sm" type="button" (click)="move(o, 'ready')">Prête <app-icon name="arrow" [size]="14" /></button> }
                  }
                </div>
              </article>
            } @empty {
              <div class="none">Rien pour l'instant</div>
            }
          </section>
        }
      </div>
    </div>
  `,
  styles: `
    .kpi { padding: 12px 18px; display: flex; flex-direction: column; gap: 4px; min-width: 96px; }
    .kpi strong { font-size: 22px; }
    .board { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; align-items: start; }
    @media (max-width: 900px) { .board { grid-template-columns: 1fr; } }
    .col { border-radius: 22px; padding: 16px; display: flex; flex-direction: column; gap: 12px; min-height: 360px; transition: transform .2s, box-shadow .2s; }
    .col.amber { background: var(--amber); color: #2B2D42; }
    .col.primary { background: var(--primary); color: #FFFFFF; }
    .col.peach { background: var(--peach); color: var(--ink); }
    .col.over { transform: scale(1.01); box-shadow: 0 0 0 3px var(--navy); }
    .col header { padding: 4px 4px 2px; }
    .count { width: 26px; height: 26px; border-radius: 50%; background: #2B2D42; color: #FBF7F2; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 800; }
    .ticket { color: #2B2D42; background: #FFFFFF; border: 0; padding: 16px; display: flex; flex-direction: column; gap: 10px; cursor: grab; }
    .ticket.busy { opacity: .5; }
    .ticket.waiting { opacity: .75; cursor: default; }
    .ok { color: var(--green); font-weight: 700; }
    .none { padding: 24px; text-align: center; border: 2px dashed rgba(43,45,66,.25); border-radius: 16px; font-size: 13px; font-weight: 600; opacity: .7; }
  `,
})
export class Kanban {
  private readonly orderApi = inject(OrderApi);
  private readonly restaurantApi = inject(RestaurantApi);
  private readonly toast = inject(ToastService);
  protected readonly dt = dt;
  protected readonly columns = COLUMNS;
  protected readonly moment = new Date().getHours() < 16 ? 'midi' : 'soir';

  protected readonly orders = signal<Order[]>([]);
  protected readonly error = signal(false);
  protected readonly over = signal<ColumnId | null>(null);
  protected readonly busyId = signal<number | null>(null);
  protected dragged: Order | null = null;

  protected readonly byColumn = computed(() => {
    const list = [...this.orders()].sort((a, b) => b.id - a.id);
    return {
      new: list.filter((o) => COLUMNS[0].statuses.includes(o.status)),
      kitchen: list.filter((o) => COLUMNS[1].statuses.includes(o.status)),
      ready: list.filter((o) => COLUMNS[2].statuses.includes(o.status)),
    } as Record<ColumnId, Order[]>;
  });
  protected readonly inProgress = computed(() => this.byColumn().new.length + this.byColumn().kitchen.length);
  protected readonly revenue = computed(() => this.orders().filter((o) => o.status !== 'CANCELLED' && o.status !== 'CREATED').reduce((s, o) => s + o.totalAmount, 0));

  constructor() {
    // relecture automatique toutes les 10 secondes
    // les commandes de MON restaurant (GET /api/restaurants/mine), relues toutes les 10 secondes
    this.restaurantApi.myRestaurantId()
      .pipe(
        switchMap((id) => timer(0, 10000).pipe(
          switchMap(() => this.orderApi.byRestaurant(id).pipe(catchError(() => { this.error.set(true); return EMPTY; }))),
        )),
        takeUntilDestroyed(),
      )
      .subscribe((o) => { this.orders.set(o); this.error.set(false); });
  }

  protected drop(to: ColumnId): void {
    this.over.set(null);
    if (this.dragged) this.move(this.dragged, to);
    this.dragged = null;
  }

  protected move(o: Order, to: ColumnId): void {
    const steps = stepsTo(o.status, to);
    if (steps.length === 0) return;
    this.busyId.set(o.id);
    concat(...steps.map((s) => this.orderApi.updateStatus(o.id, s))).pipe(last()).subscribe({
      next: (updated) => {
        this.orders.update((l) => l.map((x) => (x.id === o.id ? updated : x)));
        this.busyId.set(null);
        this.toast.show(to === 'ready' ? `#${o.id} est prête, le livreur est prévenu` : `#${o.id} part en cuisine`);
      },
      error: (e) => { this.busyId.set(null); this.toast.show(e.error?.detail ?? 'Action impossible', 'error'); },
    });
  }

  protected refuse(o: Order): void {
    this.orderApi.updateStatus(o.id, 'CANCELLED').subscribe({
      next: (u) => { this.orders.update((l) => l.map((x) => (x.id === o.id ? u : x))); this.toast.show(`#${o.id} refusée`, 'info'); },
      error: (e) => this.toast.show(e.error?.detail ?? 'Action impossible', 'error'),
    });
  }

  protected itemsText(o: Order): string {
    return o.items.map((i) => `${i.quantity} × ${i.dishName}`).join(' · ');
  }

  protected ago(iso: string): string {
    const min = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
    return min < 1 ? "à l'instant" : min < 60 ? `il y a ${min} min` : `il y a ${Math.floor(min / 60)} h`;
  }
}
