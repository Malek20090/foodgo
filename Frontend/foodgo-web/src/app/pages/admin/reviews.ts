import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ReviewApi } from '../../api/review.api';
import { RestaurantApi } from '../../api/restaurant.api';

/** Page 20 – Admin : avis clients (review-service) avec la répartition des notes. */
@Component({
  selector: 'app-admin-reviews',
  template: `
    <div class="page">
      <div><h1>Avis clients</h1><p class="muted small">{{ reviews().length }} avis · note moyenne {{ avg() }} / 5</p></div>

      <div class="grid-12">
        <aside class="card cream stack" style="grid-column: span 4">
          <span class="kicker" style="color: #6E6A78">Note moyenne</span>
          <strong class="display big">{{ avg() }}</strong>
          <span class="stars">{{ stars(Math.round(+avg())) }}</span>
          @for (n of [5, 4, 3, 2, 1]; track n) {
            <button type="button" class="dist" [class.on]="only() === n" (click)="only.set(only() === n ? null : n)">
              <span>{{ n }} ★</span>
              <div class="bar-bg light grow"><div class="bar-fill" [style.width.%]="pct(n)"></div></div>
              <span class="small">{{ countOf(n) }}</span>
            </button>
          }
        </aside>

        <section class="stack" style="grid-column: span 8">
          @for (r of shown(); track r.id) {
            <article class="card review fade-in">
              <span class="note" [class.bad]="r.rating <= 2">{{ r.rating }}</span>
              <div class="grow stack" style="gap: 4px">
                <div class="spread"><strong>{{ names()[r.restaurantId] ?? 'Restaurant ' + r.restaurantId }}</strong><span class="muted small">Commande #{{ r.orderId }}</span></div>
                <span class="stars small">{{ stars(r.rating) }}</span>
                <p>{{ r.comment || '—' }}</p>
              </div>
            </article>
          } @empty { <p class="muted">Aucun avis.</p> }
        </section>
      </div>
    </div>
  `,
  styles: `
    .big { font-size: 56px; line-height: 1; }
    .stars { color: #E4572E; letter-spacing: 2px; }
    .dist { display: flex; align-items: center; gap: 10px; border: 0; background: transparent; cursor: pointer; color: #2B2D42; font-weight: 600; padding: 4px 6px; border-radius: 10px; }
    .dist.on { background: #FCE3D6; }
    .light { background: #EFE6DB; }
    .review { display: flex; gap: 16px; align-items: flex-start; }
    .note { width: 48px; height: 48px; border-radius: 14px; background: var(--green); color: #FFFFFF; display: flex; align-items: center; justify-content: center; font-family: var(--display); font-weight: 800; font-size: 20px; flex: 0 0 auto; }
    .note.bad { background: var(--primary); }
  `,
})
export class AdminReviews {
  protected readonly Math = Math;
  protected readonly reviews = toSignal(inject(ReviewApi).all(), { initialValue: [] });
  protected readonly names = toSignal(inject(RestaurantApi).names(), { initialValue: {} as Record<number, string | undefined> });
  protected readonly only = signal<number | null>(null);
  protected readonly shown = computed(() => this.reviews().filter((r) => !this.only() || r.rating === this.only()));
  protected readonly avg = computed(() => {
    const l = this.reviews();
    return l.length ? (l.reduce((s, r) => s + r.rating, 0) / l.length).toFixed(1) : '–';
  });

  protected countOf(n: number): number {
    return this.reviews().filter((r) => r.rating === n).length;
  }

  protected pct(n: number): number {
    return this.reviews().length ? (this.countOf(n) / this.reviews().length) * 100 : 0;
  }

  protected stars(n: number): string {
    return '★'.repeat(n) + '☆'.repeat(5 - n);
  }
}
