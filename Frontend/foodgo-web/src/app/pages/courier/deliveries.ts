import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DeliveryApi } from '../../api/delivery.api';
import { Delivery } from '../../api/models';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { dt } from '../../core/format';
import { IconComponent } from '../../shared/icon';
import { DELIVERY_STATUS } from './courier-status';

/** Page 11 – Livreur : je suis dispo + mes livraisons (pensé pour le téléphone). */
@Component({
  selector: 'app-deliveries',
  imports: [RouterLink, IconComponent],
  template: `
    <div class="page narrow">
      <div class="spread">
        <div><span class="muted small strong">Salut {{ auth.username() || 'livreur' }}</span><h1 style="font-size: 30px">Espace livreur</h1></div>
        <span class="avatar">{{ auth.initials() }}</span>
      </div>

      <div class="card dispo">
        <div class="spread"><h2>{{ available() ? 'Je suis dispo' : 'En pause' }}</h2>
          <button type="button" class="switch big" [class.on]="available()" (click)="toggle()" [attr.aria-pressed]="available()" aria-label="Disponible"></button></div>
        <p class="muted small">{{ available() ? 'Tu reçois les nouvelles livraisons autour de toi.' : 'Tu ne reçois plus de nouvelles livraisons.' }}</p>
      </div>

      <div class="two">
        <a class="card navy kpi" routerLink="/livreur/gains"><span class="kicker" style="color: #FCE3D6">Gains du jour</span><strong class="display">{{ dt(earned()) }}</strong></a>
        <div class="card kpi"><span class="kicker">Livraisons</span><strong class="display">{{ doneCount() }}</strong></div>
      </div>

      <h2>Mes livraisons</h2>
      @for (d of list(); track d.id) {
        <article class="card stack d fade-in">
          <div class="spread"><a class="title" [routerLink]="['/livreur/course', d.id]">#{{ d.orderId }} · {{ d.restaurantName }}</a>
            <span [class]="'badge ' + st[d.status].badge">{{ st[d.status].label }}</span></div>
          <span class="muted small"><app-icon name="pin" [size]="13" /> {{ d.address }} · {{ dt(d.fee) }}</span>
          @if (st[d.status].next) {
            <div class="row">
              <a class="btn sm ghost" [routerLink]="['/livreur/course', d.id]">Voir la course</a>
              <button class="btn peach grow" type="button" (click)="advance(d)">{{ st[d.status].action }}</button>
            </div>
          }
        </article>
      } @empty {
        @for (i of [1, 2]; track i) { <div class="skel" style="height: 120px; border-radius: 22px"></div> }
      }
    </div>
  `,
  styles: `
    .strong { font-weight: 700; }
    .avatar { width: 52px; height: 52px; border-radius: 50%; background: var(--primary); color: #FFFFFF; display: flex; align-items: center; justify-content: center; font-family: var(--display); font-weight: 800; font-size: 18px; }
    .dispo { display: flex; flex-direction: column; gap: 10px; }
    .two { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
    .kpi { display: flex; flex-direction: column; gap: 8px; }
    .kpi strong { font-size: 26px; }
    .d .title { font-family: var(--display); font-weight: 800; font-size: 17px; }
  `,
})
export class Deliveries {
  private readonly api = inject(DeliveryApi);
  private readonly toast = inject(ToastService);
  protected readonly auth = inject(AuthService);
  protected readonly dt = dt;
  protected readonly st = DELIVERY_STATUS;

  protected readonly list = signal<Delivery[]>([]);
  protected readonly available = signal(true);
  protected readonly doneCount = computed(() => this.list().filter((d) => d.status === 'DELIVERED').length);
  protected readonly earned = computed(() => this.list().filter((d) => d.status === 'DELIVERED').reduce((s, d) => s + d.fee, 0));

  constructor() {
    // À l'ouverture : le livreur est « dispo » côté serveur (créé au 1er appel) et reçoit une livraison en attente
    this.api.setAvailability(true).subscribe(() => this.api.mine().subscribe((l) => this.list.set(l)));
  }

  protected toggle(): void {
    const v = !this.available();
    this.available.set(v);
    this.api.setAvailability(v).subscribe(() => this.toast.show(v ? 'Tu es dispo' : 'Pause activée', v ? 'ok' : 'info'));
  }

  protected advance(d: Delivery): void {
    const next = this.st[d.status].next;
    if (!next) return;
    this.api.updateStatus(d.id, next).subscribe(() => {
      this.list.update((l) => l.map((x) => (x.id === d.id ? { ...x, status: next } : x)));
      this.toast.show(next === 'DELIVERED' ? `Livrée ! +${dt(d.fee)}` : next === 'PICKED_UP' ? 'Commande récupérée' : 'En route vers le client');
    });
  }
}
