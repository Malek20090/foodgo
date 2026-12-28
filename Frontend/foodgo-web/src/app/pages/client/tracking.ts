import { Component, computed, inject, input, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, merge, of, switchMap, timer } from 'rxjs';
import { OrderApi } from '../../api/order.api';
import { DeliveryApi } from '../../api/delivery.api';
import { ReviewApi } from '../../api/review.api';
import { RestaurantApi } from '../../api/restaurant.api';
import { ToastService } from '../../core/toast.service';
import { OrderStreamService } from '../../core/order-stream.service';
import { StatusHistory } from '../../api/models';
import { dt, hhmm } from '../../core/format';
import { ConfettiComponent } from '../../shared/confetti';
import { IconComponent } from '../../shared/icon';
import { RouteMapComponent } from '../../shared/route-map';
import { ORDER_STATUS, TIMELINE, stepIndex } from '../../shared/status';

const MOODS = [
  { value: 1, face: '😣', label: 'Très déçu' }, { value: 2, face: '😕', label: 'Bof' }, { value: 3, face: '😐', label: 'Correct' },
  { value: 4, face: '😋', label: 'Bon' }, { value: 5, face: '🤩', label: 'Excellent' },
];

/**
 * Page 5 – Suivi en direct + notation.
 * La commande est relue toutes les 5 s (plus tard : WebSocket / notification-service).
 */
@Component({
  selector: 'app-tracking',
  imports: [RouterLink, ConfettiComponent, IconComponent, RouteMapComponent],
  template: `
    <app-confetti [show]="order()?.status === 'DELIVERED' && !rated()" />
    <div class="page">
      <a routerLink="/commandes" class="back muted small"><app-icon name="back" [size]="16" /> Mes commandes</a>

      @if (order(); as o) {
        <div class="grid-12">
          <section class="stack" style="grid-column: span 8">
            <div class="card navy head">
              <div class="spread">
                <div class="stack" style="gap: 6px">
                  <span class="badge amber" style="align-self: flex-start">{{ status[o.status].label }}</span>
                  <h1>{{ title() }}</h1>
                  <span class="muted">Commande #{{ o.id }} · {{ restaurantName() }} · {{ dt(o.totalAmount) }}</span>
                </div>
                @if (o.status !== 'DELIVERED' && o.status !== 'CANCELLED') {
                  <div class="eta"><span class="kicker" style="color: #FCE3D6">Arrivée</span><strong>{{ eta() }}</strong><span class="small">min</span></div>
                }
              </div>
              <app-route-map [dark]="true" [height]="190" [moving]="o.status === 'PICKED_UP'" [progress]="progress()" />
            </div>

            @if (o.status === 'DELIVERED') {
              <div class="card peach rate">
                @if (rated()) {
                  <h3 class="pop-in">Merci pour ta note !</h3>
                  <p class="muted">Ton avis aide {{ restaurantName() }} à s'améliorer.</p>
                } @else {
                  <h3>C'était comment ?</h3>
                  <div class="faces">
                    @for (m of moods; track m.value) {
                      <button type="button" class="face" [class.on]="rating() === m.value" (click)="rating.set(m.value)" [attr.aria-label]="m.label">
                        <span>{{ m.face }}</span><small>{{ m.label }}</small>
                      </button>
                    }
                  </div>
                  <textarea class="input" [value]="comment()" (input)="comment.set($any($event.target).value)" placeholder="Un petit mot pour le resto ? (facultatif)"></textarea>
                  <button class="btn" type="button" (click)="rate()" [disabled]="!rating()">Envoyer ma note</button>
                }
              </div>
            }

            <div class="card stack">
              <h3>Ta commande</h3>
              @for (i of o.items; track i.dishId) {
                <div class="spread"><span>{{ i.quantity }} × {{ i.dishName }}</span><span>{{ dt(i.subTotal) }}</span></div>
              }
              <div class="spread total"><span>Total</span><span>{{ dt(o.totalAmount) }}</span></div>
              <span class="muted small"><app-icon name="pin" [size]="14" /> {{ o.deliveryAddress }}</span>
            </div>
          </section>

          <aside class="stack" style="grid-column: span 4">
            <div class="card stack">
              <h3>Étapes</h3>
              <ol class="timeline">
                @for (s of timeline; track s.status; let i = $index) {
                  <li [class.done]="i < step()" [class.now]="i === step()">
                    <span class="dot"></span>
                    <div><strong>{{ s.label }}</strong>@if (stepInfo()[s.status]; as h) { <br /><span class="muted small">{{ hhmm(h.changedAt) }} · {{ h.changedBy }}</span> }</div>
                  </li>
                }
              </ol>
              @if (o.status === 'CANCELLED') {
                <span class="badge grey">Annulée{{ stepInfo()['CANCELLED'] ? ' à ' + hhmm(stepInfo()['CANCELLED']!.changedAt) + ' · ' + stepInfo()['CANCELLED']!.changedBy : '' }}</span>
              }
              <span class="live small"><i></i> Suivi en direct</span>
            </div>

            @if (courier(); as c) {
              <div class="card courier">
                <span class="avatar">{{ c.courierName.slice(0, 1) }}</span>
                <div class="grow"><strong>{{ c.courierName }}</strong><br /><span class="muted small">Ton livreur · scooter</span></div>
                <button class="icon-btn" type="button" aria-label="Appeler le livreur"><app-icon name="phone" [size]="18" /></button>
              </div>
            }
            <a class="card flat help" routerLink="/support"><app-icon name="chat" /> <span><strong>Un souci ?</strong><br /><span class="muted small">Parle au support en direct</span></span></a>
          </aside>
        </div>
      } @else if (notFound()) {
        <div class="card empty"><h2>Commande introuvable</h2><p class="muted">Elle n'existe pas ou appartient à un autre compte.</p><a class="btn" routerLink="/commandes">Mes commandes</a></div>
      } @else {
        <div class="skel" style="height: 320px; border-radius: 22px"></div>
      }
    </div>
  `,
  styles: `
    .back { display: inline-flex; align-items: center; gap: 4px; font-weight: 600; }
    .head { display: flex; flex-direction: column; gap: 18px; }
    .eta { display: flex; flex-direction: column; align-items: center; padding: 14px 20px; border-radius: 18px; background: var(--primary); }
    .eta strong { font-family: var(--display); font-size: 40px; line-height: 1; }
    .total { font-family: var(--display); font-weight: 800; font-size: 18px; border-top: 1px solid var(--line); padding-top: 10px; }
    .timeline { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; }
    .timeline li { display: flex; gap: 12px; padding-bottom: 16px; position: relative; color: var(--sub); }
    .timeline li::before { content: ''; position: absolute; left: 8px; top: 20px; bottom: 0; width: 2px; background: var(--line); }
    .timeline li:last-child::before { display: none; }
    .timeline .dot { width: 18px; height: 18px; border-radius: 50%; border: 2px solid var(--line); background: var(--card); flex: 0 0 auto; }
    .timeline li.done { color: var(--ink); }
    .timeline li.done .dot { background: var(--green); border-color: var(--green); }
    .timeline li.now { color: var(--ink); }
    .timeline li.now .dot { background: var(--primary); border-color: var(--primary); box-shadow: 0 0 0 5px var(--peach); }
    .courier { display: flex; align-items: center; gap: 12px; }
    .live { display: inline-flex; align-items: center; gap: 6px; color: var(--green); font-weight: 700; }
    .live i { width: 8px; height: 8px; border-radius: 50%; background: var(--green); animation: live 1.4s ease-in-out infinite; }
    @keyframes live { 50% { opacity: .3; } }
    .avatar { width: 48px; height: 48px; border-radius: 50%; background: var(--primary); color: #FFFFFF; display: flex; align-items: center; justify-content: center; font-family: var(--display); font-weight: 800; font-size: 20px; }
    .help { display: flex; align-items: center; gap: 12px; color: var(--primary); }
    .help strong { color: var(--ink); }
    .rate { display: flex; flex-direction: column; gap: 14px; }
    .faces { display: flex; gap: 10px; flex-wrap: wrap; }
    .face { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 10px 12px; border-radius: 16px; border: 1px solid transparent; background: var(--card); cursor: pointer; transition: transform .2s; }
    .face span { font-size: 30px; }
    .face small { font-size: 11px; color: var(--sub); }
    .face.on { border-color: var(--primary); transform: scale(1.1); }
  `,
})
export class Tracking {
  readonly id = input.required<string>();

  private readonly orderApi = inject(OrderApi);
  private readonly deliveryApi = inject(DeliveryApi);
  private readonly reviewApi = inject(ReviewApi);
  private readonly restaurantApi = inject(RestaurantApi);
  private readonly toast = inject(ToastService);
  protected readonly dt = dt;
  protected readonly hhmm = hhmm;
  protected readonly status = ORDER_STATUS;
  protected readonly timeline = TIMELINE;
  protected readonly moods = MOODS;

  protected readonly notFound = signal(false);
  private readonly orderId = computed(() => Number(this.id()));

  private readonly stream = inject(OrderStreamService);

  /**
   * La commande et son historique : rechargés dès que order-service pousse un changement (SSE),
   * et toutes les 30 s par sécurité si le flux est coupé.
   */
  private readonly data = toSignal(
    toObservable(this.orderId).pipe(
      switchMap((id) =>
        merge(timer(0, 30000), this.stream.watch(id)).pipe(
          switchMap(() =>
            forkJoin({
              order: this.orderApi.get(id),
              history: this.orderApi.history(id).pipe(catchError(() => of([] as StatusHistory[]))),
            }),
          ),
        ),
      ),
      catchError(() => { this.notFound.set(true); return of(undefined); }),
    ),
  );
  protected readonly order = computed(() => this.data()?.order);

  /** Pour chaque statut : la 1re fois qu'il a été atteint (heure + auteur). */
  protected readonly stepInfo = computed(() => {
    const info: Partial<Record<string, StatusHistory>> = {};
    for (const h of this.data()?.history ?? []) info[h.status] ??= h;
    return info;
  });
  protected readonly courier = toSignal(toObservable(this.orderId).pipe(switchMap((id) => this.deliveryApi.byOrder(id))));
  private readonly names = toSignal(this.restaurantApi.names(), { initialValue: {} as Record<number, string | undefined> });
  protected readonly restaurantName = computed(() => this.names()[this.order()?.restaurantId ?? 0] ?? 'Ton resto');

  protected readonly step = computed(() => stepIndex(this.order()?.status ?? 'CREATED'));
  protected readonly progress = computed(() => (this.order()?.status === 'DELIVERED' ? 1 : this.step() >= 5 ? 0.6 : 0.02));
  protected readonly eta = computed(() => [35, 32, 28, 22, 15, 9, 0][Math.max(0, this.step())]);
  protected readonly title = computed(() => {
    switch (this.order()?.status) {
      case 'CREATED': return 'En attente du paiement';
      case 'PAID': return 'Le resto regarde ta commande';
      case 'ACCEPTED': case 'PREPARING': return 'Ça chauffe en cuisine';
      case 'READY': return 'Prête, le livreur arrive';
      case 'PICKED_UP': return 'Ton livreur est en route';
      case 'DELIVERED': return 'Bon appétit !';
      default: return 'Commande annulée';
    }
  });

  protected readonly rating = signal(0);
  protected readonly comment = signal('');
  protected readonly rated = signal(false);

  protected rate(): void {
    const o = this.order();
    if (!o) return;
    this.reviewApi.create({ orderId: o.id, restaurantId: o.restaurantId, rating: this.rating(), comment: this.comment() }).subscribe(() => {
      this.rated.set(true);
      this.toast.show('Merci pour ta note !');
    });
  }
}
