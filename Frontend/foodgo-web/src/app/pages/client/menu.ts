import { Component, computed, inject, input, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';
import { RestaurantApi } from '../../api/restaurant.api';
import { Dish } from '../../api/models';
import { CartService } from '../../core/cart.service';
import { ToastService } from '../../core/toast.service';
import { dt } from '../../core/format';
import { FoodArtComponent } from '../../shared/food-art';
import { IconComponent } from '../../shared/icon';
import { CartPanel } from './cart-panel';

/** Page 2 – Menu d'un restaurant + panier à droite. L'id vient de l'URL (/restaurants/:id). */
@Component({
  selector: 'app-menu',
  imports: [RouterLink, FoodArtComponent, IconComponent, CartPanel],
  template: `
    <div class="page">
      <a routerLink="/" class="back muted small"><app-icon name="back" [size]="16" /> Tous les restos</a>

      @if (restaurant(); as r) {
        <section class="banner" [style.background]="r.color" [class.dark]="r.color === '#2B2D42' || r.color === '#E4572E'">
          <div class="stack">
            <span class="badge light" style="align-self: flex-start">{{ r.open ? 'Ouvert' : 'Fermé' }} · {{ r.deliveryTime }}</span>
            <h1>{{ r.name }}</h1>
            <span>{{ r.category }} · {{ r.city }} · Livraison {{ dt(r.deliveryFee) }}</span>
          </div>
          <app-food-art [kind]="r.art" [size]="150" />
        </section>
      } @else { <div class="skel" style="height: 190px; border-radius: 22px"></div> }

      <div class="grid-12">
        <section class="stack" style="grid-column: span 8">
          <div class="row">
            @for (c of categories(); track c) {
              <button class="chip" type="button" [class.on]="category() === c" (click)="category.set(c)">{{ c }}</button>
            }
          </div>

          @if (dishes() === undefined) {
            @for (i of [1, 2, 3]; track i) { <div class="skel" style="height: 104px; border-radius: 22px"></div> }
          }
          @for (d of shown(); track d.id) {
            <article class="card dish fade-in" [class.off]="!d.available">
              <div class="art"><app-food-art [kind]="d.art" [size]="76" /></div>
              <div class="grow stack" style="gap: 4px">
                <h3>{{ d.name }}</h3>
                <span class="muted small">{{ d.description }}</span>
                <strong class="display">{{ dt(d.price) }}</strong>
              </div>
              @if (d.available) {
                <button class="btn" type="button" (click)="add(d)" [attr.aria-label]="'Ajouter ' + d.name"><app-icon name="plus" [size]="16" /> Ajouter</button>
              } @else {
                <span class="badge grey">Indisponible</span>
              }
            </article>
          }
        </section>
        <div style="grid-column: span 4"><app-cart-panel /></div>
      </div>
    </div>
  `,
  styles: `
    .back { display: inline-flex; align-items: center; gap: 4px; font-weight: 600; }
    .banner { border-radius: 22px; padding: 28px 32px; display: flex; align-items: center; justify-content: space-between; gap: 20px; color: #2B2D42; }
    .banner.dark { color: #FBF7F2; }
    .dish { display: flex; align-items: center; gap: 18px; padding: 16px; }
    .dish.off { opacity: .6; }
    .art { width: 96px; height: 96px; border-radius: 18px; background: var(--peach); display: flex; align-items: center; justify-content: center; flex: 0 0 auto; }
  `,
})
export class Menu {
  /** Paramètre de route :id (grâce à withComponentInputBinding). */
  readonly id = input.required<string>();

  private readonly api = inject(RestaurantApi);
  private readonly cart = inject(CartService);
  private readonly toast = inject(ToastService);
  protected readonly dt = dt;

  private readonly restaurantId = computed(() => Number(this.id()));
  protected readonly restaurant = toSignal(toObservable(this.restaurantId).pipe(switchMap((id) => this.api.get(id))));
  protected readonly dishes = toSignal(toObservable(this.restaurantId).pipe(switchMap((id) => this.api.dishes(id))));

  protected readonly category = signal('Tout');
  protected readonly categories = computed(() => ['Tout', ...new Set((this.dishes() ?? []).map((d) => d.category))]);
  protected readonly shown = computed(() =>
    (this.dishes() ?? []).filter((d) => this.category() === 'Tout' || d.category === this.category()),
  );

  protected add(d: Dish): void {
    const switching = this.cart.restaurantId() !== null && this.cart.restaurantId() !== d.restaurantId;
    this.cart.add(d, this.restaurant()?.name ?? '');
    this.toast.show(switching ? 'Nouveau resto : panier vidé, ' + d.name + ' ajouté' : d.name + ' ajouté au panier', switching ? 'info' : 'ok');
  }
}
