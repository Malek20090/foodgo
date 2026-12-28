import { Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { IconComponent } from './icon';

/** Le trajet, en % de la carte (x, y) : du restaurant (début) à la maison (fin). */
const PATH: [number, number][] = [[10, 75], [24, 74], [33, 50], [45, 30], [60, 28], [70, 52], [80, 50], [90, 35]];

/**
 * Petite carte stylisée : le resto, la maison et le livreur sur le trajet.
 * progress : 0 (au resto) → 1 (chez le client). moving : le livreur fait des allers-retours (démo).
 */
@Component({
  selector: 'app-route-map',
  imports: [IconComponent],
  template: `
    <div class="map" [class.dark]="dark()" [style.height.px]="height()">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path class="street" d="M0 25 H100 M0 75 H100 M22 0 V100 M65 0 V100" />
        <polyline class="route" [attr.points]="points" />
      </svg>
      <span class="pt resto" title="Restaurant"><app-icon name="store" [size]="16" /></span>
      <span class="pt home" title="Adresse de livraison"><app-icon name="pin" [size]="16" /></span>
      <span class="rider" [style.left.%]="pos()[0]" [style.top.%]="pos()[1]"><app-icon name="scooter" [size]="18" /></span>
    </div>
  `,
  styles: `
    .map { position: relative; border-radius: 18px; overflow: hidden; background: #F3EBE1; }
    .map.dark { background: #363952; }
    svg { position: absolute; inset: 0; width: 100%; height: 100%; }
    .street { stroke: #FFFFFF; stroke-width: 7; fill: none; opacity: .8; vector-effect: non-scaling-stroke; }
    .dark .street { stroke: #2B2D42; }
    .route { stroke: #E4572E; stroke-width: 3; stroke-dasharray: 2 8; stroke-linecap: round; fill: none; vector-effect: non-scaling-stroke; }
    .pt, .rider { position: absolute; border-radius: 50%; display: flex; align-items: center; justify-content: center; transform: translate(-50%, -50%); }
    .pt { width: 34px; height: 34px; }
    .resto { left: 10%; top: 75%; background: #2B2D42; color: #FBF7F2; }
    .home { left: 90%; top: 35%; background: #E4572E; color: #FFFFFF; }
    .rider { width: 40px; height: 40px; background: #FBF7F2; color: #E4572E; box-shadow: 0 6px 16px rgba(0,0,0,.2); transition: left .9s linear, top .9s linear; }
  `,
})
export class RouteMapComponent {
  readonly progress = input(0.5);
  readonly moving = input(false);
  readonly dark = input(false);
  readonly height = input(160);

  protected readonly points = PATH.map((p) => p.join(',')).join(' ');
  private readonly tick = signal(0);

  protected readonly pos = computed<[number, number]>(() => {
    let t = this.progress();
    if (this.moving()) {
      const k = this.tick() % 20; // aller-retour en 20 pas
      t = 0.1 + 0.6 * (k <= 10 ? k / 10 : (20 - k) / 10);
    }
    return pointAt(Math.min(1, Math.max(0, t)));
  });

  constructor() {
    const id = setInterval(() => this.tick.update((n) => n + 1), 900);
    inject(DestroyRef).onDestroy(() => clearInterval(id));
  }
}

/** Point situé à la fraction t du trajet (interpolation linéaire entre les points). */
function pointAt(t: number): [number, number] {
  const seg = t * (PATH.length - 1);
  const i = Math.min(PATH.length - 2, Math.floor(seg));
  const f = seg - i;
  const [a, b] = [PATH[i], PATH[i + 1]];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
}
