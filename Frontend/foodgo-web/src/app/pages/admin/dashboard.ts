import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { AdminApi } from '../../api/admin.api';
import { ReclamationApi } from '../../api/reclamation.api';
import { RecrutementApi } from '../../api/recrutement.api';
import { dt } from '../../core/format';
import { RECLAMATION_STATUS } from '../client/support';

/** Page 14 – Admin : dashboard (chiffres du jour, commandes par heure, top restos, à traiter). */
@Component({
  selector: 'app-dashboard',
  imports: [RouterLink],
  template: `
    <div class="page">
      @if (stats(); as s) {
        <section class="kpis">
          <div class="card amber kpi"><span class="kicker" style="color: #2B2D42">Commandes</span><span class="value display">{{ s.orders }}</span><span class="small strong">{{ s.ordersTrend }}</span></div>
          <div class="card cream kpi"><span class="kicker" style="color: #6E6A78">Chiffre d'affaires</span><span class="value display">{{ money(s.revenue) }}</span><span class="small strong">Panier moyen {{ s.avgBasket }} DT</span></div>
          <div class="card kpi"><span class="kicker">Livreurs dispo</span><span class="value display">{{ s.activeCouriers }}</span><span class="small strong">{{ s.pausedCouriers }} hors ligne</span></div>
          <div class="card cream kpi"><span class="kicker" style="color: #6E6A78">Temps moyen</span><span class="value display">{{ s.avgTime }} min</span><span class="small strong">Objectif : 30 min</span></div>
        </section>

        <section class="grid-12">
          <div class="card stack" style="grid-column: span 8">
            <div class="spread"><h2>Commandes par heure</h2><span class="muted small">Aujourd'hui · pic à {{ peak().hour }}</span></div>
            <div class="chart" role="img" aria-label="Commandes par heure">
              @for (h of s.perHour; track h.hour) {
                <div class="col">
                  <span class="v">{{ h.count }}</span>
                  <div class="bar" [class.peak]="h === peak()" [style.height.%]="(h.count / peak().count) * 100"></div>
                  <span class="small muted">{{ h.hour }}</span>
                </div>
              }
            </div>
          </div>
          <div class="card cream stack" style="grid-column: span 4">
            <h2>Top restos</h2>
            @for (r of s.topRestaurants; track r.name; let i = $index) {
              <div class="stack" style="gap: 6px">
                <div class="spread small strong"><span>{{ r.name }}</span><span>{{ r.orders }}</span></div>
                <div class="bar-bg light"><div class="bar-fill" [style.width.%]="(r.orders / (s.topRestaurants[0].orders || 1)) * 100" [style.background]="topColors[i]"></div></div>
              </div>
            }
          </div>
        </section>
      } @else {
        <div class="skel" style="height: 130px; border-radius: 22px"></div>
        <div class="skel" style="height: 300px; border-radius: 22px"></div>
      }

      <section class="grid-12">
        <div class="card peach todo" style="grid-column: span 6">
          <div class="spread"><h2>Réclamations à traiter</h2><span class="count">{{ openReclamations().length }}</span></div>
          @for (r of openReclamations(); track r.id) {
            <a class="item" routerLink="/admin/reclamations"><strong>#{{ r.orderId }}</strong><span class="grow">{{ r.type }}</span><span class="st">{{ rst[r.status].label }}</span></a>
          } @empty { <p class="small">Tout est traité.</p> }
        </div>
        <div class="card primary todo" style="grid-column: span 6">
          <div class="spread"><h2>Candidatures</h2><span class="count light">{{ pending().length }}</span></div>
          @for (c of pending(); track c.id) {
            <div class="item on-primary"><strong>{{ c.type === 'LIVREUR' ? 'Livreur' : 'Restaurant' }}</strong><span class="grow">{{ c.city }} · {{ c.details }}</span>
              <a class="btn sm light" routerLink="/admin/recrutement">Voir</a></div>
          } @empty { <p class="small">Aucune candidature en attente.</p> }
        </div>
      </section>
    </div>
  `,
  styles: `
    .kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 18px; }
    @media (max-width: 900px) { .kpis { grid-template-columns: 1fr 1fr; } }
    .kpi { display: flex; flex-direction: column; gap: 8px; }
    .kpi .value { font-size: 34px; letter-spacing: -1px; line-height: 1; }
    .strong { font-weight: 700; }
    .chart { height: 220px; display: flex; align-items: flex-end; gap: 10px; padding-top: 24px; }
    .col { flex: 1; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; gap: 6px; }
    .bar { width: 100%; border-radius: 8px 8px 4px 4px; background: var(--primary); }
    .bar.peak { background: #FCE3D6; }
    .v { font-size: 11px; font-weight: 700; }
    .light { background: #EFE6DB; }
    .todo { display: flex; flex-direction: column; gap: 10px; }
    .peach { color: #2B2D42; background: #FCE3D6; }
    .count { width: 30px; height: 30px; border-radius: 50%; background: #2B2D42; color: #FBF7F2; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 13px; }
    .count.light { background: #FBF7F2; color: #2B2D42; }
    .item { display: flex; align-items: center; gap: 10px; padding: 10px 14px; border-radius: 14px; background: #FFFFFF; color: #2B2D42; font-size: 14px; }
    .item.on-primary { background: rgba(255,255,255,.14); color: #FFFFFF; }
    .st { color: #C9461F; font-weight: 700; font-size: 13px; }
  `,
})
export class Dashboard {
  private readonly admin = inject(AdminApi);
  protected readonly rst = RECLAMATION_STATUS;
  protected readonly topColors = ['#F4A261', '#E4572E', '#2B2D42', '#2A9D6F'];
  protected readonly stats = toSignal(this.admin.stats());
  private readonly reclamations = toSignal(inject(ReclamationApi).all(), { initialValue: [] });
  private readonly candidatures = toSignal(inject(RecrutementApi).all(), { initialValue: [] });

  protected readonly peak = computed(() => (this.stats()?.perHour ?? []).reduce((b, h) => (h.count > b.count ? h : b), { hour: '', count: 1 }));
  protected readonly openReclamations = computed(() => this.reclamations().filter((r) => r.status === 'OUVERTE' || r.status === 'EN_COURS'));
  protected readonly pending = computed(() => this.candidatures().filter((c) => c.status === 'EN_ATTENTE'));

  protected money(n: number): string {
    return n.toLocaleString('fr-FR') + ' DT';
  }
  protected readonly dt = dt;
}
