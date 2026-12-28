import { switchMap } from 'rxjs';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RestaurantApi } from '../../api/restaurant.api';
import { Restaurant } from '../../api/models';
import { ToastService } from '../../core/toast.service';
import { dt } from '../../core/format';
import { FoodArtComponent } from '../../shared/food-art';

/** Page 10 – Restaurateur : infos de mon restaurant, avec aperçu de la carte vue par les clients. */
@Component({
  selector: 'app-resto-profile',
  imports: [FormsModule, FoodArtComponent],
  template: `
    <div class="page">
      <div><h1>Mon restaurant</h1><p class="muted small">Ces infos sont visibles par les clients sur l'accueil et le menu.</p></div>

      @if (r(); as resto) {
        <div class="grid-12">
          <form class="card stack" style="grid-column: span 7" (ngSubmit)="save()">
            <div class="spread open">
              <div><strong>{{ resto.open ? 'Ouvert' : 'Fermé' }}</strong><br /><span class="muted small">Fermé = plus aucune commande possible</span></div>
              <button type="button" class="switch big" [class.on]="resto.open" (click)="patch({ open: !resto.open })" aria-label="Ouvert ou fermé"></button>
            </div>
            <label class="field">Nom <input class="input" [ngModel]="resto.name" (ngModelChange)="patch({ name: $event })" name="name" /></label>
            <div class="two">
              <label class="field">Catégorie <input class="input" [ngModel]="resto.category" (ngModelChange)="patch({ category: $event })" name="category" /></label>
              <label class="field">Ville <input class="input" [ngModel]="resto.city" (ngModelChange)="patch({ city: $event })" name="city" /></label>
            </div>
            <div class="two">
              <label class="field">Temps de livraison <input class="input" [ngModel]="resto.deliveryTime" (ngModelChange)="patch({ deliveryTime: $event })" name="time" /></label>
              <label class="field">Frais de livraison (DT) <input class="input" type="number" step="0.5" [ngModel]="resto.deliveryFee" (ngModelChange)="patch({ deliveryFee: +$event })" name="fee" /></label>
            </div>
            <div class="two">
              <label class="field">Horaires <input class="input" [ngModel]="resto.hours" (ngModelChange)="patch({ hours: $event })" name="hours" placeholder="11h – 23h" /></label>
              <label class="field">Téléphone <input class="input" [ngModel]="resto.phone" (ngModelChange)="patch({ phone: $event })" name="phone" placeholder="71 000 000" /></label>
            </div>
            <label class="field">Description <textarea class="input" [ngModel]="resto.description" (ngModelChange)="patch({ description: $event })" name="desc" placeholder="La meilleure pizza au feu de bois d'Ariana…"></textarea></label>
            <div class="field">Couleur de la carte
              <div class="row">
                @for (c of colors; track c) {
                  <button type="button" class="swatch" [style.background]="c" [class.on]="resto.color === c" (click)="patch({ color: c })" [attr.aria-label]="'Couleur ' + c"></button>
                }
              </div>
            </div>
            <button class="btn" type="submit" [disabled]="saving()">{{ saving() ? 'Enregistrement…' : 'Enregistrer' }}</button>
          </form>

          <aside class="stack" style="grid-column: span 5">
            <span class="kicker">Aperçu côté client</span>
            <div class="card preview">
              <div class="r-art" [style.background]="resto.color">
                <span class="badge light">{{ resto.deliveryTime }}</span>
                @if (!resto.open) { <span class="badge navy closed">Fermé</span> }
                <app-food-art [kind]="resto.art" [size]="120" />
              </div>
              <div class="r-body"><h3>{{ resto.name || 'Nom du resto' }}</h3><span class="muted small">{{ resto.category }} · Livraison {{ dt(resto.deliveryFee) }}</span></div>
            </div>
            <div class="card peach flat stack">
              <h3>Ce mois-ci</h3>
              <div class="spread"><span>Commandes</span><strong>312</strong></div>
              <div class="spread"><span>Note moyenne</span><strong>4,6 / 5</strong></div>
              <div class="spread"><span>Temps de préparation</span><strong>14 min</strong></div>
            </div>
          </aside>
        </div>
      } @else { <div class="skel" style="height: 420px; border-radius: 22px"></div> }
    </div>
  `,
  styles: `
    .open { padding: 14px 16px; border-radius: 16px; background: var(--soft); }
    .two { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .swatch { width: 38px; height: 38px; border-radius: 50%; border: 2px solid var(--line); cursor: pointer; }
    .swatch.on { box-shadow: 0 0 0 3px var(--card), 0 0 0 5px var(--primary); }
    .preview { padding: 0; overflow: hidden; }
    .r-art { height: 160px; display: flex; align-items: center; justify-content: center; position: relative; }
    .r-art .badge { position: absolute; left: 12px; top: 12px; }
    .r-art .closed { left: auto; right: 12px; }
    .r-body { padding: 14px 16px 16px; display: flex; flex-direction: column; gap: 4px; }
  `,
})
export class RestoProfile {
  private readonly api = inject(RestaurantApi);
  private readonly toast = inject(ToastService);
  protected readonly dt = dt;
  protected readonly colors = ['#F4A261', '#E4572E', '#FCE3D6', '#2B2D42', '#2A9D6F'];
  protected readonly r = signal<Restaurant | undefined>(undefined);
  protected readonly saving = signal(false);

  constructor() {
    this.api.myRestaurantId().pipe(switchMap((id) => this.api.get(id))).subscribe((r) => this.r.set(r && { hours: '11h – 23h', phone: '71 000 000', description: '', ...r }));
  }

  protected patch(change: Partial<Restaurant>): void {
    this.r.update((r) => r && { ...r, ...change });
  }

  protected save(): void {
    const r = this.r();
    if (!r) return;
    this.saving.set(true);
    this.api.update(r).subscribe(() => { this.saving.set(false); this.toast.show('Restaurant enregistré'); });
  }
}
