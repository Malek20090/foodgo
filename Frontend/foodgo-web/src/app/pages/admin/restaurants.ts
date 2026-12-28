import { Component, inject, signal } from '@angular/core';
import { RestaurantApi } from '../../api/restaurant.api';
import { Restaurant } from '../../api/models';
import { ToastService } from '../../core/toast.service';
import { dt } from '../../core/format';
import { FoodArtComponent } from '../../shared/food-art';

/** Chiffres d'exemple par restaurant (plus tard : calculés à partir d'order-service et review-service). */
const STATS: Record<number, { orders: number; rating: number; prep: number }> = {
  1: { orders: 71, rating: 4.6, prep: 14 }, 2: { orders: 44, rating: 4.1, prep: 18 }, 3: { orders: 58, rating: 4.8, prep: 9 }, 4: { orders: 26, rating: 4.7, prep: 12 },
};

/** Page 16 – Admin : restaurants partenaires (ouvrir / suspendre). */
@Component({
  selector: 'app-admin-restaurants',
  imports: [FoodArtComponent],
  template: `
    <div class="page">
      <div class="spread">
        <div><h1>Restaurants</h1><p class="muted small">{{ list().length }} partenaires · {{ openCount() }} ouverts maintenant</p></div>
      </div>
      <div class="cards">
        @for (r of list(); track r.id) {
          <article class="card resto">
            <div class="head" [style.background]="r.color"><app-food-art [kind]="r.art" [size]="80" /></div>
            <div class="spread"><h3>{{ r.name }}</h3><span [class]="'badge ' + (r.open ? 'green' : 'grey')">{{ r.open ? 'Ouvert' : 'Fermé' }}</span></div>
            <span class="muted small">{{ r.category }} · {{ r.city }}</span>
            <div class="nums">
              <div><strong>{{ stats[r.id]?.orders ?? 0 }}</strong><span class="muted small">commandes</span></div>
              <div><strong>{{ stats[r.id]?.rating ?? '–' }} ★</strong><span class="muted small">note</span></div>
              <div><strong>{{ stats[r.id]?.prep ?? '–' }} min</strong><span class="muted small">préparation</span></div>
            </div>
            <div class="spread foot">
              <span class="small muted">Livraison {{ dt(r.deliveryFee) }}</span>
              <button class="btn sm" [class.ghost]="r.open" type="button" (click)="toggle(r)">{{ r.open ? 'Suspendre' : 'Réactiver' }}</button>
            </div>
          </article>
        } @empty {
          @for (i of [1, 2, 3, 4]; track i) { <div class="skel" style="height: 280px; border-radius: 22px"></div> }
        }
      </div>
    </div>
  `,
  styles: `
    .resto { display: flex; flex-direction: column; gap: 10px; }
    .head { height: 110px; border-radius: 16px; display: flex; align-items: center; justify-content: center; }
    .nums { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; padding: 10px 0; }
    .nums div { display: flex; flex-direction: column; gap: 2px; }
    .foot { border-top: 1px solid var(--line); padding-top: 12px; }
  `,
})
export class AdminRestaurants {
  private readonly api = inject(RestaurantApi);
  private readonly toast = inject(ToastService);
  protected readonly dt = dt;
  protected readonly stats = STATS;
  protected readonly list = signal<Restaurant[]>([]);

  constructor() {
    this.api.list().subscribe((l) => this.list.set(l));
  }

  protected openCount(): number {
    return this.list().filter((r) => r.open).length;
  }

  protected toggle(r: Restaurant): void {
    const updated = { ...r, open: !r.open };
    this.api.update(updated).subscribe(() => {
      this.list.update((l) => l.map((x) => (x.id === r.id ? updated : x)));
      this.toast.show(`${r.name} ${updated.open ? 'réactivé' : 'suspendu'}`, updated.open ? 'ok' : 'info');
    });
  }
}
