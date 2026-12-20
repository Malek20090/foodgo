import { Component, computed, inject, signal } from '@angular/core';
import { DeliveryApi } from '../../api/delivery.api';
import { dt } from '../../core/format';

/** Page 13 – Livreur : mes gains de la semaine (graphique en barres). */
@Component({
  selector: 'app-earnings',
  template: `
    <div class="page narrow">
      <h1 style="font-size: 30px">Mes gains</h1>

      <div class="card navy total">
        <span class="kicker" style="color: #FCE3D6">Cette semaine</span>
        <strong class="display">{{ dt(total()) }}</strong>
        <span class="muted small">{{ count() }} livraisons · versement lundi</span>
      </div>

      <div class="card stack">
        <div class="spread"><h3>Par jour</h3><span class="muted small">Meilleur jour : {{ best()?.day }}</span></div>
        <div class="chart" role="img" [attr.aria-label]="'Gains par jour, total ' + dt(total())">
          @for (w of week(); track w.day) {
            <div class="col">
              <span class="v">{{ w.amount }}</span>
              <div class="bar" [class.best]="w === best()" [style.height.%]="(w.amount / max()) * 100"></div>
              <span class="small muted">{{ w.day }}</span>
            </div>
          }
        </div>
      </div>

      <div class="two">
        <div class="card peach flat kpi"><span class="kicker">Moyenne / course</span><strong class="display">{{ dt(count() ? total() / count() : 0) }}</strong></div>
        <div class="card flat kpi"><span class="kicker">Note clients</span><strong class="display">4,9 ★</strong></div>
      </div>

      <div class="card stack">
        <h3>Derniers versements</h3>
        @for (p of payouts; track p.date) {
          <div class="spread pay"><span>{{ p.date }}</span><span class="badge green">Versé</span><strong>{{ dt(p.amount) }}</strong></div>
        }
      </div>
    </div>
  `,
  styles: `
    .total { display: flex; flex-direction: column; gap: 6px; }
    .total strong { font-size: 40px; }
    .chart { height: 180px; display: flex; align-items: flex-end; gap: 10px; padding-top: 20px; }
    .col { flex: 1; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; gap: 6px; }
    .bar { width: 100%; max-width: 36px; border-radius: 10px 10px 4px 4px; background: var(--amber); transition: height .5s ease; }
    .bar.best { background: var(--primary); }
    .v { font-size: 11px; font-weight: 700; }
    .two { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
    .kpi { display: flex; flex-direction: column; gap: 6px; }
    .kpi strong { font-size: 22px; }
    .pay { padding: 10px 0; border-top: 1px solid var(--line); }
  `,
})
export class Earnings {
  private readonly api = inject(DeliveryApi);
  protected readonly dt = dt;
  protected readonly week = signal<{ day: string; amount: number; count: number }[]>([]);
  protected readonly total = computed(() => this.week().reduce((s, w) => s + w.amount, 0));
  protected readonly count = computed(() => this.week().reduce((s, w) => s + w.count, 0));
  protected readonly max = computed(() => Math.max(1, ...this.week().map((w) => w.amount)));
  protected readonly best = computed(() => this.week().reduce<{ day: string; amount: number; count: number } | undefined>((b, w) => (!b || w.amount > b.amount ? w : b), undefined));
  protected readonly payouts = [
    { date: 'Lundi 14 déc.', amount: 176.5 }, { date: 'Lundi 7 déc.', amount: 158 }, { date: 'Lundi 30 nov.', amount: 191 },
  ];

  constructor() {
    this.api.earnings().subscribe((w) => this.week.set(w));
  }
}
