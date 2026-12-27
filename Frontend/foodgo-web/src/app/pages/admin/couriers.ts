import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AdminApi, CourierState } from '../../api/admin.api';

const STATE: Record<CourierState, { label: string; badge: string }> = {
  DISPO: { label: 'Dispo', badge: 'green' },
  EN_COURSE: { label: 'En course', badge: 'primary' },
  PAUSE: { label: 'Pause', badge: 'amber' },
  HORS_LIGNE: { label: 'Hors ligne', badge: 'grey' },
};

/** Page 17 – Admin : livreurs (état en direct, livraisons du jour, note). */
@Component({
  selector: 'app-admin-couriers',
  template: `
    <div class="page">
      <div><h1>Livreurs</h1><p class="muted small">{{ couriers().length }} livreurs inscrits</p></div>

      <section class="states">
        @for (s of states; track s) {
          <button type="button" class="card state" [class.on]="filter() === s" (click)="filter.set(filter() === s ? null : s)">
            <span [class]="'badge ' + st[s].badge">{{ st[s].label }}</span>
            <strong class="display">{{ count(s) }}</strong>
          </button>
        }
      </section>

      <div class="card table-wrap">
        <table class="table">
          <thead><tr><th>Livreur</th><th>Zone</th><th>Véhicule</th><th>Aujourd'hui</th><th>Note</th><th>État</th></tr></thead>
          <tbody>
            @for (c of shown(); track c.id) {
              <tr>
                <td><div class="row" style="gap: 10px"><span class="av">{{ c.name.slice(0, 1) }}</span><strong>{{ c.name }}</strong></div></td>
                <td class="muted">{{ c.zone }}</td>
                <td>{{ c.vehicle }}</td>
                <td><strong>{{ c.today }}</strong> <span class="muted small">courses</span></td>
                <td>{{ c.rating ? c.rating + ' ★' : '—' }}</td>
                <td><span [class]="'badge ' + st[c.state].badge">{{ st[c.state].label }}</span></td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
  styles: `
    .states { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
    @media (max-width: 800px) { .states { grid-template-columns: 1fr 1fr; } }
    .state { display: flex; align-items: center; justify-content: space-between; cursor: pointer; color: inherit; font: inherit; text-align: left; }
    .state strong { font-size: 30px; }
    .state.on { border-color: var(--primary); box-shadow: 0 0 0 2px var(--primary); }
    .av { width: 34px; height: 34px; border-radius: 50%; background: var(--primary); color: #FFFFFF; display: flex; align-items: center; justify-content: center; font-weight: 800; }
  `,
})
export class AdminCouriers {
  protected readonly st = STATE;
  protected readonly states: CourierState[] = ['DISPO', 'EN_COURSE', 'PAUSE', 'HORS_LIGNE'];
  protected readonly couriers = toSignal(inject(AdminApi).couriers(), { initialValue: [] });
  protected readonly filter = signal<CourierState | null>(null);
  protected readonly shown = computed(() => this.couriers().filter((c) => !this.filter() || c.state === this.filter()));

  protected count(s: CourierState): number {
    return this.couriers().filter((c) => c.state === s).length;
  }
}
