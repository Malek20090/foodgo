import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RestaurantApi } from '../../api/restaurant.api';
import { Dish, FoodArt } from '../../api/models';
import { ToastService } from '../../core/toast.service';
import { dt } from '../../core/format';
import { FoodArtComponent } from '../../shared/food-art';
import { IconComponent } from '../../shared/icon';

/** Page 9 – Restaurateur : mes plats (disponible / indisponible, ajout d'un plat). */
@Component({
  selector: 'app-dishes',
  imports: [FormsModule, FoodArtComponent, IconComponent],
  template: `
    <div class="page">
      <div class="spread">
        <div><h1>Mes plats</h1><p class="muted small">{{ available() }} disponibles sur {{ dishes().length }} · un plat indisponible n'est plus commandable.</p></div>
        <button class="btn" type="button" (click)="adding.set(!adding())"><app-icon [name]="adding() ? 'x' : 'plus'" [size]="16" /> {{ adding() ? 'Fermer' : 'Nouveau plat' }}</button>
      </div>

      @if (adding()) {
        <form class="card form fade-in" (ngSubmit)="add()">
          <label class="field">Nom <input class="input" [(ngModel)]="draft.name" name="name" required /></label>
          <label class="field">Prix (DT) <input class="input" type="number" step="0.5" min="0" [(ngModel)]="draft.price" name="price" required /></label>
          <label class="field">Catégorie <input class="input" [(ngModel)]="draft.category" name="category" /></label>
          <label class="field">Dessin
            <select class="input" [(ngModel)]="draft.art" name="art">
              @for (a of arts; track a) { <option [value]="a">{{ a }}</option> }
            </select></label>
          <label class="field wide">Description <input class="input" [(ngModel)]="draft.description" name="description" /></label>
          <button class="btn" type="submit" [disabled]="!draft.name.trim() || !draft.price">Ajouter le plat</button>
        </form>
      }

      <div class="row">
        @for (c of categories(); track c) { <button class="chip" type="button" [class.on]="category() === c" (click)="category.set(c)">{{ c }}</button> }
      </div>

      <div class="cards">
        @for (d of shown(); track d.id) {
          <article class="card dish" [class.off]="!d.available">
            <div class="art"><app-food-art [kind]="d.art" [size]="90" /></div>
            <div class="spread"><h3>{{ d.name }}</h3><strong>{{ dt(d.price) }}</strong></div>
            <span class="muted small">{{ d.category }} · {{ d.description }}</span>
            <div class="spread toggle">
              <span class="small strong">{{ d.available ? 'Disponible' : 'Indisponible' }}</span>
              <button type="button" class="switch" [class.on]="d.available" (click)="toggle(d)" [attr.aria-pressed]="d.available"
                      [attr.aria-label]="'Disponibilité de ' + d.name"></button>
            </div>
          </article>
        } @empty {
          @for (i of [1, 2, 3]; track i) { <div class="skel" style="height: 250px; border-radius: 22px"></div> }
        }
      </div>
    </div>
  `,
  styles: `
    .form { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; align-items: end; }
    .form .wide { grid-column: span 3; }
    @media (max-width: 900px) { .form { grid-template-columns: 1fr; } .form .wide { grid-column: auto; } }
    .dish { display: flex; flex-direction: column; gap: 10px; transition: opacity .2s; }
    .dish.off { opacity: .85; }
    .dish.off .art { filter: grayscale(.8); }
    .art { height: 120px; border-radius: 16px; background: var(--peach); display: flex; align-items: center; justify-content: center; }
    .toggle { border-top: 1px solid var(--line); padding-top: 10px; margin-top: auto; }
    .strong { font-weight: 700; }
  `,
})
export class Dishes {
  private readonly api = inject(RestaurantApi);
  private readonly toast = inject(ToastService);
  protected readonly dt = dt;
  protected readonly arts: FoodArt[] = ['pizza', 'burger', 'lablabi', 'bowl', 'drink', 'fries', 'dessert'];

  protected readonly dishes = signal<Dish[]>([]);
  protected readonly category = signal('Tout');
  protected readonly adding = signal(false);
  protected readonly categories = computed(() => ['Tout', ...new Set(this.dishes().map((d) => d.category))]);
  protected readonly shown = computed(() => this.dishes().filter((d) => this.category() === 'Tout' || d.category === this.category()));
  protected readonly available = computed(() => this.dishes().filter((d) => d.available).length);

  private restaurantId = 0;
  protected draft = this.emptyDraft();

  constructor() {
    // le restaurant du restaurateur connecté (GET /api/restaurants/mine), puis son menu
    this.api.myRestaurantId().subscribe((id) => {
      this.restaurantId = id;
      this.api.dishes(id).subscribe((d) => this.dishes.set(d));
    });
  }

  protected toggle(d: Dish): void {
    const available = !d.available;
    this.dishes.update((l) => l.map((x) => (x.id === d.id ? { ...x, available } : x))); // réponse immédiate à l'écran
    this.api.setAvailability(d.id, available).subscribe({
      next: () => this.toast.show(`${d.name} : ${available ? 'disponible' : 'indisponible'}`, available ? 'ok' : 'info'),
      error: () => {
        this.dishes.update((l) => l.map((x) => (x.id === d.id ? { ...x, available: d.available } : x)));
        this.toast.show('Impossible de changer la disponibilité', 'error');
      },
    });
  }

  protected add(): void {
    this.api.addDish({ ...this.draft, name: this.draft.name.trim(), price: Number(this.draft.price), restaurantId: this.restaurantId, available: true })
      .subscribe((d) => {
        this.dishes.update((l) => [...l, d]);
        this.toast.show(`${d.name} ajouté au menu`);
        this.draft = this.emptyDraft();
        this.adding.set(false);
      });
  }

  private emptyDraft() {
    return { name: '', price: 0, category: 'Pizzas', description: '', art: 'pizza' as FoodArt };
  }
}
