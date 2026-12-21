import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DeliveryApi } from '../../api/delivery.api';
import { Delivery } from '../../api/models';
import { ToastService } from '../../core/toast.service';
import { dt } from '../../core/format';
import { ConfettiComponent } from '../../shared/confetti';
import { IconComponent } from '../../shared/icon';
import { RouteMapComponent } from '../../shared/route-map';
import { DELIVERY_STATUS } from './courier-status';

/** Page 12 – Livreur : la course en cours (carte, étapes, bouton géant). */
@Component({
  selector: 'app-ride',
  imports: [RouterLink, ConfettiComponent, IconComponent, RouteMapComponent],
  template: `
    <app-confetti [show]="d()?.status === 'DELIVERED'" />
    <div class="page narrow">
      <a routerLink="/livreur" class="back muted small"><app-icon name="back" [size]="16" /> Mes livraisons</a>

      @if (d(); as d) {
        <div class="spread"><h1 style="font-size: 30px">Course #{{ d.orderId }}</h1><span [class]="'badge ' + st[d.status].badge">{{ st[d.status].label }}</span></div>
        <app-route-map [height]="230" [moving]="d.status === 'ON_THE_WAY'" [progress]="d.status === 'DELIVERED' ? 1 : 0" />

        <div class="card stack">
          <div class="stop" [class.done]="d.status !== 'ASSIGNED'">
            <span class="ic"><app-icon name="store" [size]="18" /></span>
            <div class="grow"><span class="kicker">Récupérer</span><br /><strong>{{ d.restaurantName }}</strong></div>
            <button class="icon-btn" type="button" aria-label="Appeler le restaurant"><app-icon name="phone" [size]="18" /></button>
          </div>
          <div class="line"></div>
          <div class="stop" [class.done]="d.status === 'DELIVERED'">
            <span class="ic home"><app-icon name="pin" [size]="18" /></span>
            <div class="grow"><span class="kicker">Livrer</span><br /><strong>{{ d.address }}</strong></div>
            <button class="icon-btn" type="button" aria-label="Appeler le client"><app-icon name="phone" [size]="18" /></button>
          </div>
        </div>

        <div class="card peach flat spread"><span>Tu gagnes sur cette course</span><strong class="display">{{ dt(d.fee) }}</strong></div>

        @if (st[d.status].next) {
          <button class="btn block giant" type="button" (click)="advance(d)">{{ st[d.status].action }}</button>
        } @else {
          <div class="card empty pop-in"><h2>Bien joué !</h2><p class="muted">Course terminée. +{{ dt(d.fee) }}</p><a class="btn" routerLink="/livreur">Retour aux livraisons</a></div>
        }
      } @else { <div class="skel" style="height: 400px; border-radius: 22px"></div> }
    </div>
  `,
  styles: `
    .back { display: inline-flex; align-items: center; gap: 4px; font-weight: 600; }
    .stop { display: flex; align-items: center; gap: 12px; }
    .ic { width: 42px; height: 42px; border-radius: 50%; background: var(--navy); color: #FBF7F2; display: flex; align-items: center; justify-content: center; }
    .ic.home { background: var(--primary); }
    .stop.done .ic { background: var(--green); }
    .line { margin-left: 20px; width: 2px; height: 18px; background: var(--line); }
    .giant { min-height: 64px; font-size: 18px; }
  `,
})
export class Ride {
  readonly id = input.required<string>();
  private readonly api = inject(DeliveryApi);
  private readonly toast = inject(ToastService);
  protected readonly dt = dt;
  protected readonly st = DELIVERY_STATUS;
  protected readonly d = signal<Delivery | undefined>(undefined);
  private readonly deliveryId = computed(() => Number(this.id()));

  ngOnInit(): void {
    this.api.get(this.deliveryId()).subscribe((d) => this.d.set(d));
  }

  protected advance(d: Delivery): void {
    const next = this.st[d.status].next;
    if (!next) return;
    this.api.updateStatus(d.id, next).subscribe(() => {
      this.d.set({ ...d, status: next });
      if (next === 'PICKED_UP') this.toast.show('En route vers le client');
    });
  }
}
