import { Component, computed, inject, signal } from '@angular/core';
import { RecrutementApi } from '../../api/recrutement.api';
import { Candidature, CandidatureType } from '../../api/models';
import { ToastService } from '../../core/toast.service';
import { IconComponent } from '../../shared/icon';

const STATUS = {
  EN_ATTENTE: { label: 'En attente', badge: 'amber' },
  ACCEPTEE: { label: 'Acceptée', badge: 'green' },
  REFUSEE: { label: 'Refusée', badge: 'grey' },
} as const;

/** Page 19 – Admin : candidatures livreurs et restaurants (recrutement-service). */
@Component({
  selector: 'app-admin-candidatures',
  imports: [IconComponent],
  template: `
    <div class="page">
      <div class="spread">
        <div><h1>Recrutement</h1><p class="muted small">{{ pendingCount() }} candidature{{ pendingCount() > 1 ? 's' : '' }} en attente</p></div>
        <div class="row">
          <button class="chip" type="button" [class.on]="type() === null" (click)="type.set(null)">Toutes</button>
          <button class="chip" type="button" [class.on]="type() === 'LIVREUR'" (click)="type.set('LIVREUR')">Livreurs</button>
          <button class="chip" type="button" [class.on]="type() === 'RESTAURANT'" (click)="type.set('RESTAURANT')">Restaurants</button>
        </div>
      </div>

      <div class="cards">
        @for (c of shown(); track c.id) {
          <article class="card cand fade-in">
            <div class="spread">
              <span class="ic" [class.resto]="c.type === 'RESTAURANT'"><app-icon [name]="c.type === 'LIVREUR' ? 'scooter' : 'store'" /></span>
              <span [class]="'badge ' + status[c.status ?? 'EN_ATTENTE'].badge">{{ status[c.status ?? 'EN_ATTENTE'].label }}</span>
            </div>
            <h3>{{ c.fullName }}</h3>
            <span class="muted small">{{ c.type === 'LIVREUR' ? 'Livreur' : 'Restaurant' }} · {{ c.city }} · {{ c.details }}</span>
            <span class="small"><app-icon name="phone" [size]="14" /> {{ c.phone }}</span>
            @if (c.status === 'EN_ATTENTE') {
              <div class="row">
                <button class="btn sm ghost grow" type="button" (click)="decide(c, 'REFUSEE')">Refuser</button>
                <button class="btn sm grow" type="button" (click)="decide(c, 'ACCEPTEE')">Accepter</button>
              </div>
            }
          </article>
        } @empty { <p class="muted">Aucune candidature.</p> }
      </div>
    </div>
  `,
  styles: `
    .cand { display: flex; flex-direction: column; gap: 10px; }
    .ic { width: 46px; height: 46px; border-radius: 14px; background: var(--primary); color: #FFFFFF; display: flex; align-items: center; justify-content: center; }
    .ic.resto { background: var(--amber); color: #2B2D42; }
    .row { margin-top: auto; }
  `,
})
export class AdminCandidatures {
  private readonly api = inject(RecrutementApi);
  private readonly toast = inject(ToastService);
  protected readonly status = STATUS;
  protected readonly list = signal<Candidature[]>([]);
  protected readonly type = signal<CandidatureType | null>(null);
  protected readonly shown = computed(() => this.list().filter((c) => !this.type() || c.type === this.type()));
  protected readonly pendingCount = computed(() => this.list().filter((c) => c.status === 'EN_ATTENTE').length);

  constructor() {
    this.api.all().subscribe((l) => this.list.set(l));
  }

  protected decide(c: Candidature, status: 'ACCEPTEE' | 'REFUSEE'): void {
    this.api.decide(c.id!, status).subscribe(() => {
      this.list.update((l) => l.map((x) => (x.id === c.id ? { ...x, status } : x)));
      this.toast.show(`${c.fullName} : ${status === 'ACCEPTEE' ? 'acceptée' : 'refusée'}`, status === 'ACCEPTEE' ? 'ok' : 'info');
    });
  }
}
