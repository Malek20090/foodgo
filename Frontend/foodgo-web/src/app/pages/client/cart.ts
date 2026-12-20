import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';
import { OrderApi } from '../../api/order.api';
import { PaymentApi } from '../../api/payment.api';
import { PaymentMethod } from '../../api/models';
import { AuthService } from '../../core/auth.service';
import { CartService } from '../../core/cart.service';
import { ToastService } from '../../core/toast.service';
import { dt } from '../../core/format';
import { ConfettiComponent } from '../../shared/confetti';
import { FoodArtComponent } from '../../shared/food-art';
import { IconComponent } from '../../shared/icon';

/**
 * Page 3 – Panier et paiement.
 * 1) POST /api/orders (order-service, réel)  2) paiement (payment-service, mock pour l'instant)
 */
@Component({
  selector: 'app-cart',
  imports: [FormsModule, RouterLink, ConfettiComponent, FoodArtComponent, IconComponent],
  template: `
    <app-confetti [show]="paid()" />
    <div class="page">
      <h1>Ton panier</h1>

      @if (cart.count() === 0 && !paid()) {
        <div class="card empty">
          <div class="plate" aria-hidden="true"><app-food-art kind="dessert" [size]="70" /></div>
          <h2>Ton panier est vide</h2>
          <p class="muted">Tu as faim ? Les restos du quartier t'attendent.</p>
          <a class="btn" routerLink="/">Voir les restos</a>
        </div>
      } @else if (paid()) {
        <div class="card empty pop-in">
          <span class="ok"><app-icon name="check" [size]="40" [stroke]="3" /></span>
          <h2>Commande payée !</h2>
          <p class="muted">On te redirige vers le suivi en direct…</p>
        </div>
      } @else {
        <div class="grid-12">
          <section class="stack" style="grid-column: span 7">
            <div class="card stack">
              <div class="spread"><h3>{{ cart.restaurantName() }}</h3><button class="btn sm ghost" type="button" (click)="cart.clear()">Vider</button></div>
              @for (l of cart.lines(); track l.dish.id) {
                <div class="line">
                  <div class="art"><app-food-art [kind]="l.dish.art" [size]="52" /></div>
                  <div class="grow"><strong>{{ l.dish.name }}</strong><br /><span class="muted small">{{ dt(l.dish.price) }} l'unité</span></div>
                  <div class="qty">
                    <button type="button" (click)="cart.change(l.dish.id, -1)" aria-label="Retirer un"><app-icon name="minus" [size]="14" /></button>
                    <span>{{ l.qty }}</span>
                    <button type="button" (click)="cart.change(l.dish.id, 1)" aria-label="Ajouter un"><app-icon name="plus" [size]="14" /></button>
                  </div>
                  <strong class="sub">{{ dt(l.qty * l.dish.price) }}</strong>
                </div>
              }
            </div>

            <div class="card stack">
              <h3>Livraison</h3>
              <label class="field">Adresse
                <input class="input" [(ngModel)]="address" name="address" placeholder="Rue, quartier, ville" />
              </label>
              <h3 style="margin-top: 8px">Paiement</h3>
              <div class="methods">
                <button type="button" class="method" [class.on]="method() === 'CARD'" (click)="method.set('CARD')"><app-icon name="wallet" /> Carte bancaire</button>
                <button type="button" class="method" [class.on]="method() === 'CASH'" (click)="method.set('CASH')"><app-icon name="box" /> Espèces à la livraison</button>
              </div>
            </div>
          </section>

          <aside style="grid-column: span 5">
            <div class="card summary stack">
              <h3>Récapitulatif</h3>
              <div class="free">
                @if (cart.freeLeft() > 0) {
                  <span class="small">Ajoute <strong>{{ dt(cart.freeLeft()) }}</strong> et la livraison est offerte</span>
                } @else { <span class="small"><strong>Livraison offerte</strong> débloquée !</span> }
                <div class="bar-bg"><div class="bar-fill" [style.width.%]="cart.freePct()"></div></div>
              </div>
              <div class="spread"><span class="muted">Sous-total</span><span>{{ dt(cart.subtotal()) }}</span></div>
              <div class="spread"><span class="muted">Livraison</span><span>{{ cart.fee() === 0 ? 'Offerte' : dt(cart.fee()) }}</span></div>
              <div class="spread total"><span>Total</span><span>{{ dt(cart.total()) }}</span></div>
              @if (auth.loggedIn()) {
                <button class="btn block" type="button" (click)="pay()" [disabled]="busy() || address.trim().length < 3">
                  {{ busy() ? 'Paiement en cours…' : (method() === 'CARD' ? 'Payer ' + dt(cart.total()) : 'Commander') }}
                </button>
              } @else {
                <button class="btn block" type="button" (click)="auth.login('/panier')">Se connecter pour commander</button>
              }
              <span class="muted small center">Paiement sécurisé · Annulation gratuite avant acceptation</span>
            </div>
          </aside>
        </div>
      }
    </div>
  `,
  styles: `
    .line { display: flex; align-items: center; gap: 14px; padding: 8px 0; border-top: 1px solid var(--line); }
    .art { width: 64px; height: 64px; border-radius: 16px; background: var(--peach); display: flex; align-items: center; justify-content: center; }
    .qty { display: flex; align-items: center; gap: 10px; background: var(--soft); border-radius: 999px; padding: 4px; }
    .qty button { width: 30px; height: 30px; border-radius: 50%; border: 0; background: var(--card); cursor: pointer; display: flex; align-items: center; justify-content: center; }
    .qty span { min-width: 16px; text-align: center; font-weight: 700; }
    .sub { min-width: 96px; text-align: right; }
    .methods { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .method { display: flex; align-items: center; gap: 10px; padding: 16px; border-radius: 16px; border: 1px solid var(--line); background: var(--card); cursor: pointer; font-weight: 600; }
    .method.on { border: 2px solid var(--primary); background: var(--peach); color: var(--peach-ink); }
    .summary { position: sticky; top: 100px; }
    .free { display: flex; flex-direction: column; gap: 8px; padding: 12px; border-radius: 14px; background: var(--peach); color: var(--peach-ink); }
    .total { font-family: var(--display); font-weight: 800; font-size: 22px; }
    .center { text-align: center; }
    .plate { width: 120px; height: 120px; border-radius: 50%; background: var(--soft); display: flex; align-items: center; justify-content: center; box-shadow: inset 0 0 0 14px var(--card), 0 0 0 1px var(--line); }
    .ok { width: 80px; height: 80px; border-radius: 50%; background: var(--green); color: #FFFFFF; display: flex; align-items: center; justify-content: center; }
  `,
})
export class CartPage {
  protected readonly cart = inject(CartService);
  protected readonly auth = inject(AuthService);
  private readonly orderApi = inject(OrderApi);
  private readonly paymentApi = inject(PaymentApi);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  protected readonly dt = dt;

  protected address = 'Rue 7, Cité Ettadhamen, Ariana';
  protected readonly method = signal<PaymentMethod>('CARD');
  protected readonly busy = signal(false);
  protected readonly paid = signal(false);

  protected pay(): void {
    const restaurantId = this.cart.restaurantId();
    if (!restaurantId) return;
    this.busy.set(true);
    const total = this.cart.total();
    this.orderApi
      .create({
        restaurantId,
        deliveryAddress: this.address.trim(),
        items: this.cart.lines().map((l) => ({ dishId: l.dish.id, quantity: l.qty })),
      })
      .pipe(switchMap((order) => this.paymentApi.pay(order.id, total, this.method())))
      .subscribe({
        next: (payment) => {
          this.cart.clear();
          if (payment.status === 'FAILED') {
            // la commande existe mais reste « à payer » : on l'affiche dans le suivi
            this.toast.show(`Paiement refusé : ${payment.failureReason ?? 'carte refusée'}`, 'error', 4000);
            this.router.navigate(['/commandes', payment.orderId]);
            return;
          }
          this.paid.set(true);
          setTimeout(() => this.router.navigate(['/commandes', payment.orderId]), 1800);
        },
        error: (e: HttpErrorResponse) => {
          this.busy.set(false);
          // order-service renvoie un ProblemDetail : on affiche son « detail »
          this.toast.show(e.error?.detail ?? 'Commande impossible, réessaie dans un instant', 'error', 4000);
        },
      });
  }
}
