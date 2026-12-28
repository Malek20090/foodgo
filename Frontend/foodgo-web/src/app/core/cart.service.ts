import { Injectable, computed, effect, signal } from '@angular/core';
import { Dish } from '../api/models';

export interface CartLine { dish: Dish; qty: number; }

/** Livraison offerte à partir de ce montant (idée « barre de livraison offerte »). */
export const FREE_DELIVERY_FROM = 40;
export const DELIVERY_FEE = 2.5;

/**
 * Le panier : un seul restaurant à la fois (comme l'API order-service).
 * Mémorisé dans le navigateur pour survivre au rechargement et au login Keycloak.
 */
@Injectable({ providedIn: 'root' })
export class CartService {
  readonly restaurantId = signal<number | null>(null);
  readonly restaurantName = signal<string>('');
  readonly lines = signal<CartLine[]>([]);
  /** Augmente à chaque ajout : sert à déclencher l'animation du bouton panier. */
  readonly bump = signal(0);

  readonly count = computed(() => this.lines().reduce((s, l) => s + l.qty, 0));
  readonly subtotal = computed(() => this.lines().reduce((s, l) => s + l.qty * l.dish.price, 0));
  readonly fee = computed(() => (this.subtotal() === 0 || this.subtotal() >= FREE_DELIVERY_FROM ? 0 : DELIVERY_FEE));
  readonly total = computed(() => this.subtotal() + this.fee());
  readonly freeLeft = computed(() => Math.max(0, FREE_DELIVERY_FROM - this.subtotal()));
  readonly freePct = computed(() => Math.min(100, Math.round((this.subtotal() / FREE_DELIVERY_FROM) * 100)));

  constructor() {
    try {
      const saved = JSON.parse(localStorage.getItem('foodgo-cart') ?? 'null');
      if (saved) {
        this.restaurantId.set(saved.restaurantId);
        this.restaurantName.set(saved.restaurantName);
        this.lines.set(saved.lines ?? []);
      }
    } catch { /* panier illisible : on repart de zéro */ }

    effect(() => {
      const data = { restaurantId: this.restaurantId(), restaurantName: this.restaurantName(), lines: this.lines() };
      try { localStorage.setItem('foodgo-cart', JSON.stringify(data)); } catch { /* stockage indisponible */ }
    });
  }

  /** Ajoute un plat. Si le plat vient d'un autre restaurant, le panier est vidé d'abord. */
  add(dish: Dish, restaurantName: string): void {
    if (this.restaurantId() !== dish.restaurantId) {
      this.lines.set([]);
      this.restaurantId.set(dish.restaurantId);
      this.restaurantName.set(restaurantName);
    }
    const existing = this.lines().find((l) => l.dish.id === dish.id);
    this.lines.set(
      existing
        ? this.lines().map((l) => (l.dish.id === dish.id ? { ...l, qty: l.qty + 1 } : l))
        : [...this.lines(), { dish, qty: 1 }],
    );
    this.bump.update((n) => n + 1);
  }

  change(dishId: number, delta: number): void {
    this.lines.set(
      this.lines()
        .map((l) => (l.dish.id === dishId ? { ...l, qty: l.qty + delta } : l))
        .filter((l) => l.qty > 0),
    );
    if (delta > 0) this.bump.update((n) => n + 1);
  }

  clear(): void {
    this.lines.set([]);
    this.restaurantId.set(null);
    this.restaurantName.set('');
  }
}
