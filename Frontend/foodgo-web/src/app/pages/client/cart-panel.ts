import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartService } from '../../core/cart.service';
import { dt } from '../../core/format';
import { IconComponent } from '../../shared/icon';

/** Le panier affiché à droite du menu (avec la barre « livraison offerte »). */
@Component({
  selector: 'app-cart-panel',
  imports: [RouterLink, IconComponent],
  template: `
    <aside class="card panel">
      <div class="spread"><h3>Ton panier</h3><span class="badge peach">{{ cart.count() }} article{{ cart.count() > 1 ? 's' : '' }}</span></div>
      @if (cart.count() === 0) {
        <div class="empty">
          <div class="plate" aria-hidden="true"></div>
          <strong>Ton panier est vide</strong>
          <span class="muted small">Ajoute un plat pour commencer.</span>
        </div>
      } @else {
        <span class="muted small">Chez {{ cart.restaurantName() }}</span>
        @for (l of cart.lines(); track l.dish.id) {
          <div class="line">
            <div class="grow"><strong>{{ l.dish.name }}</strong><br /><span class="muted small">{{ dt(l.dish.price) }}</span></div>
            <div class="qty">
              <button type="button" (click)="cart.change(l.dish.id, -1)" aria-label="Retirer un"><app-icon name="minus" [size]="14" /></button>
              <span>{{ l.qty }}</span>
              <button type="button" (click)="cart.change(l.dish.id, 1)" aria-label="Ajouter un"><app-icon name="plus" [size]="14" /></button>
            </div>
          </div>
        }
        <div class="free">
          @if (cart.freeLeft() > 0) {
            <span class="small">Plus que <strong>{{ dt(cart.freeLeft()) }}</strong> pour la livraison offerte</span>
          } @else {
            <span class="small"><strong>Livraison offerte</strong> débloquée !</span>
          }
          <div class="bar-bg"><div class="bar-fill" [style.width.%]="cart.freePct()"></div></div>
        </div>
        <div class="spread"><span class="muted">Sous-total</span><span>{{ dt(cart.subtotal()) }}</span></div>
        <div class="spread"><span class="muted">Livraison</span><span>{{ cart.fee() === 0 ? 'Offerte' : dt(cart.fee()) }}</span></div>
        <div class="spread total"><span>Total</span><span>{{ dt(cart.total()) }}</span></div>
        <a class="btn block" routerLink="/panier">Commander <app-icon name="arrow" [size]="16" /></a>
      }
    </aside>
  `,
  styles: `
    .panel { display: flex; flex-direction: column; gap: 14px; position: sticky; top: 100px; }
    .line { display: flex; align-items: center; gap: 10px; font-size: 14px; }
    .qty { display: flex; align-items: center; gap: 10px; background: var(--soft); border-radius: 999px; padding: 4px; }
    .qty button { width: 28px; height: 28px; border-radius: 50%; border: 0; background: var(--card); cursor: pointer; display: flex; align-items: center; justify-content: center; }
    .qty span { min-width: 14px; text-align: center; font-weight: 700; }
    .free { display: flex; flex-direction: column; gap: 8px; padding: 12px; border-radius: 14px; background: var(--peach); color: var(--peach-ink); }
    .total { font-family: var(--display); font-weight: 800; font-size: 20px; }
    .plate { width: 90px; height: 90px; border-radius: 50%; background: var(--soft); box-shadow: inset 0 0 0 12px var(--card), 0 0 0 1px var(--line); }
  `,
})
export class CartPanel {
  protected readonly cart = inject(CartService);
  protected readonly dt = dt;
}
