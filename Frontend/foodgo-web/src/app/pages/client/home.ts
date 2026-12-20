import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { RestaurantApi } from '../../api/restaurant.api';
import { OrderApi } from '../../api/order.api';
import { Dish, Order, Restaurant } from '../../api/models';
import { AuthService } from '../../core/auth.service';
import { CartService } from '../../core/cart.service';
import { ToastService } from '../../core/toast.service';
import { dt } from '../../core/format';
import { FoodArtComponent } from '../../shared/food-art';
import { IconComponent } from '../../shared/icon';
import { RouteMapComponent } from '../../shared/route-map';
import { ORDER_STATUS, isActive } from '../../shared/status';

/** Les parts de la « roue de la faim » et le resto proposé pour chacune. */
const WHEEL = [
  { label: 'Pizza', restaurantId: 1 }, { label: 'Lablabi', restaurantId: 3 }, { label: 'Burger', restaurantId: 2 },
  { label: 'Bowl', restaurantId: 4 }, { label: 'Makloub', restaurantId: 1 }, { label: 'Dessert', restaurantId: 4 },
];
const MOODS = ['Tout', 'Pressé', 'Pas cher', 'Healthy', 'Entre amis'];

/** Page 1 – Accueil client : hero, commande en cours, roue de la faim, moods, restaurants. */
@Component({
  selector: 'app-home',
  imports: [RouterLink, FoodArtComponent, IconComponent, RouteMapComponent],
  template: `
    <div class="page">
      <section class="grid-12">
        <!-- Hero -->
        <div class="card primary hero" style="grid-column: span 8">
          <span class="pill"><app-icon name="pin" [size]="14" /> {{ greeting() }}{{ auth.username() ? ', ' + auth.username() : '' }} · Cité Ettadhamen</span>
          <svg class="sticker" viewBox="0 0 120 120" aria-hidden="true">
            <defs><path id="circle" d="M60 60 m-44 0 a44 44 0 1 1 88 0 a44 44 0 1 1 -88 0" /></defs>
            <circle cx="60" cy="60" r="58" fill="#FBF7F2" />
            <text><textPath href="#circle">LIVRÉ CHAUD · EN 30 MIN · LIVRÉ CHAUD ·</textPath></text>
            <circle cx="60" cy="60" r="14" fill="#2B2D42" />
          </svg>
          <h1>Ton plat,<br /><span class="soft">ta vibe.</span></h1>
          <p class="lead">Les meilleurs restos du quartier, livrés chauds. Tu suis ton livreur en direct, du four à ta porte.</p>
          <div class="row">
            <a class="btn light" href="#restos">Commander <app-icon name="arrow" [size]="16" /></a>
            <a class="btn ghost" href="#restos">Voir les restos</a>
          </div>
          <div class="big-pizza"><app-food-art kind="pizza" [size]="300" /></div>
        </div>

        <!-- Commande en cours + raccourcis -->
        <div class="side" style="grid-column: span 4">
          @if (live(); as o) {
            <a class="card navy live" [routerLink]="['/commandes', o.id]">
              <div class="spread"><span class="badge amber">{{ status[o.status].label }}</span><span class="muted small">#{{ o.id }}</span></div>
              <h2>Arrivée dans<br />{{ eta(o) }} min</h2>
              <app-route-map [dark]="true" [moving]="o.status === 'PICKED_UP'" [progress]="o.status === 'PICKED_UP' ? .6 : .05" [height]="110" />
              <span class="small strong">Suivre en direct →</span>
            </a>
          } @else {
            <div class="card navy live">
              <span class="badge amber">Nouveau</span>
              <h2>Livraison offerte<br />dès 40 DT</h2>
              <p class="muted small">Commande chez ton resto préféré, on s'occupe du reste.</p>
              <app-route-map [dark]="true" [moving]="true" [height]="110" />
            </div>
          }
          <div class="mini">
            <a class="card peach flat" routerLink="/support"><app-icon name="chat" /><strong>Un souci ? Chat support</strong></a>
            <a class="card flat" routerLink="/rejoindre"><app-icon name="scooter" /><strong>Deviens livreur</strong></a>
          </div>
        </div>
      </section>

      <div class="marquee" aria-hidden="true">
        <div class="track">
          @for (w of marquee; track $index) { <span>{{ w }}</span><b>✦</b> }
        </div>
      </div>

      <section class="grid-12">
        <!-- Roue de la faim -->
        <div class="card wheel-card" style="grid-column: span 5">
          <div class="wheel-wrap">
            <span class="needle" aria-hidden="true"></span>
            <svg class="wheel" viewBox="-100 -100 200 200" [style.transform]="'rotate(' + angle() + 'deg)'" aria-hidden="true">
              @for (s of wheel; track s.label; let i = $index) {
                <path [attr.d]="slice(i)" [attr.fill]="wheelColors[i % 3]" stroke="#2B2D42" stroke-width="1.5" />
                <text [attr.transform]="'rotate(' + (i * 60 + 30) + ') translate(0 -62) rotate(90)'" text-anchor="middle" dominant-baseline="middle">{{ s.label.toUpperCase() }}</text>
              }
              <circle r="18" fill="#2B2D42" />
            </svg>
          </div>
          <div class="stack">
            <span class="kicker" style="color: var(--primary)">Indécis ?</span>
            <h2>La roue de la faim</h2>
            @if (picked(); as p) {
              <p class="muted fade-in">Ce soir c'est <strong>{{ p.label }}</strong> !</p>
              <a class="btn" [routerLink]="['/restaurants', p.restaurantId]">Voir le menu</a>
            } @else {
              <p class="muted">Laisse le hasard choisir ton dîner.</p>
              <button class="btn" type="button" (click)="spin()" [disabled]="spinning()">{{ spinning() ? 'Ça tourne…' : 'Tourner la roue' }}</button>
            }
          </div>
        </div>

        <!-- Top du quartier -->
        <div class="card peach top" style="grid-column: span 7">
          @if (top(); as d) {
            <app-food-art kind="pizza" [size]="130" />
            <div class="stack">
              <span class="badge navy" style="align-self: flex-start"><app-icon name="fire" [size]="12" /> Top du quartier</span>
              <h2>{{ d.name }}</h2>
              <p class="muted small">Le plat le plus commandé à Ariana aujourd'hui · Pizza Napoli</p>
              <div class="row"><strong class="display price">{{ dt(d.price) }}</strong>
                <button class="btn navy" type="button" (click)="add(d)"><app-icon name="plus" [size]="16" /> Ajouter</button></div>
            </div>
          } @else { <div class="skel" style="height: 130px; width: 100%"></div> }
        </div>
      </section>

      <section class="stack" id="restos">
        <div class="spread">
          <div><h1 style="font-size: 32px">Ton mood du moment ?</h1><p class="muted small">Tous les restos ouverts près de chez toi</p></div>
          <div class="row">
            @for (m of moods; track m) {
              <button class="chip" type="button" [class.on]="mood() === m" (click)="mood.set(m)">{{ m }}</button>
            }
          </div>
        </div>

        <div class="cards">
          @if (loading()) {
            @for (i of [1, 2, 3, 4]; track i) { <div class="skel" style="height: 230px; border-radius: 22px"></div> }
          } @else {
            @for (r of filtered(); track r.id) {
              <a class="card resto tilt" [routerLink]="['/restaurants', r.id]">
                <div class="r-art" [style.background]="r.color">
                  <span class="badge light">{{ r.deliveryTime }}</span>
                  <app-food-art [kind]="r.art" [size]="110" />
                </div>
                <div class="r-body"><h3>{{ r.name }}</h3><span class="muted small">{{ r.category }} · Livraison {{ dt(r.deliveryFee) }}</span></div>
              </a>
            } @empty { <p class="muted">Aucun resto pour ce mood… essaie un autre !</p> }
          }
        </div>
      </section>
    </div>
  `,
  styles: `
    .hero { position: relative; overflow: hidden; min-height: 400px; padding: 30px; display: flex; flex-direction: column; gap: 22px; justify-content: space-between; }
    .hero h1 { font-size: clamp(48px, 6vw, 76px); letter-spacing: -2.5px; position: relative; z-index: 1; }
    .soft { color: #FCE3D6; }
    .lead { max-width: 380px; opacity: .9; position: relative; z-index: 1; }
    .pill { align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; padding: 7px 14px; border-radius: 999px; background: rgba(255,255,255,.18); font-size: 13px; font-weight: 600; }
    .sticker { position: absolute; right: 150px; top: 28px; width: 104px; animation: fg-spin 14s linear infinite; }
    .sticker text { font-size: 12.5px; font-weight: 800; letter-spacing: 2px; fill: #2B2D42; font-family: var(--display); }
    .big-pizza { position: absolute; right: -50px; bottom: -60px; }
    .hero .row { position: relative; z-index: 1; }
    .side { display: flex; flex-direction: column; gap: 16px; }
    .live { display: flex; flex-direction: column; gap: 14px; flex: 1; }
    .live > .badge { align-self: flex-start; }
    .strong { font-weight: 700; }
    .mini { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
    .mini .card { display: flex; flex-direction: column; gap: 14px; padding: 16px; font-size: 14px; color: var(--primary); }
    .mini strong { color: var(--ink); }
    .mini .peach strong { color: var(--peach-ink); }
    .marquee { background: var(--navy); color: #FBF7F2; overflow: hidden; margin: 0 -24px; padding: 12px 0; }
    .track { display: flex; gap: 28px; width: max-content; animation: marq 22s linear infinite; font-family: var(--display); font-weight: 800; font-size: 18px; letter-spacing: 1px; }
    .track b { color: var(--amber); }
    @keyframes marq { to { transform: translateX(-50%); } }
    .wheel-card { display: flex; align-items: center; gap: 22px; }
    .wheel-wrap { position: relative; flex: 0 0 170px; }
    .wheel { width: 170px; transition: transform 2.6s cubic-bezier(.15,.85,.2,1); display: block; }
    .wheel text { font-size: 11px; font-weight: 800; fill: #2B2D42; font-family: var(--display); }
    .needle { position: absolute; left: 50%; top: -6px; transform: translateX(-50%); border: 10px solid transparent; border-top: 16px solid var(--amber); z-index: 1; }
    .top { display: flex; align-items: center; gap: 24px; }
    .price { font-size: 22px; }
    .resto { padding: 0; overflow: hidden; }
    .r-art { height: 130px; display: flex; align-items: center; justify-content: center; position: relative; }
    .r-art .badge { position: absolute; left: 10px; top: 10px; }
    .r-body { padding: 14px 16px 16px; display: flex; flex-direction: column; gap: 4px; }
    @media (max-width: 700px) { .sticker, .big-pizza { display: none; } .wheel-card { flex-direction: column; } }
  `,
})
export class Home {
  private readonly restaurantApi = inject(RestaurantApi);
  private readonly orderApi = inject(OrderApi);
  private readonly cart = inject(CartService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  protected readonly auth = inject(AuthService);

  protected readonly dt = dt;
  protected readonly status = ORDER_STATUS;
  protected readonly moods = MOODS;
  protected readonly wheel = WHEEL;
  protected readonly wheelColors = ['#F4A261', '#FCE3D6', '#FBF7F2'];
  protected readonly marquee = ['PIZZA', 'LABLABI', 'BURGER', 'MAKLOUB', 'BOWLS', 'DESSERTS', 'PIZZA', 'LABLABI', 'BURGER', 'MAKLOUB', 'BOWLS', 'DESSERTS'];

  protected readonly restaurants = signal<Restaurant[]>([]);
  protected readonly loading = signal(true);
  protected readonly mood = signal('Tout');
  protected readonly top = signal<Dish | null>(null);
  protected readonly live = signal<Order | null>(null);
  protected readonly angle = signal(0);
  protected readonly spinning = signal(false);
  protected readonly picked = signal<(typeof WHEEL)[number] | null>(null);

  protected readonly filtered = computed(() =>
    this.mood() === 'Tout' ? this.restaurants() : this.restaurants().filter((r) => r.tags.includes(this.mood())),
  );

  /** Idée « salutation selon l'heure ». */
  protected readonly greeting = computed(() => {
    const h = new Date().getHours();
    return h < 12 ? 'Sbe7 el khir' : h < 18 ? 'Bonjour' : 'Bonsoir';
  });

  constructor() {
    this.restaurantApi.list().subscribe((r) => { this.restaurants.set(r); this.loading.set(false); });
    this.restaurantApi.topDish().subscribe((d) => this.top.set(d));
    if (this.auth.mainRole() === 'CLIENT') {
      this.orderApi.mine().subscribe({
        next: (orders) => this.live.set([...orders].reverse().find((o) => isActive(o.status)) ?? null),
        error: () => this.live.set(null),
      });
    }
  }

  protected eta(o: Order): number {
    return o.status === 'PICKED_UP' ? 12 : o.status === 'READY' ? 18 : 30;
  }

  protected add(d: Dish): void {
    this.cart.add(d, 'Pizza Napoli');
    this.toast.show(`${d.name} ajoutée au panier`);
  }

  /** Une part de la roue (secteur de 60°), en coordonnées SVG. */
  protected slice(i: number): string {
    const a1 = ((i * 60 - 90) * Math.PI) / 180;
    const a2 = (((i + 1) * 60 - 90) * Math.PI) / 180;
    const r = 96;
    return `M0 0 L${r * Math.cos(a1)} ${r * Math.sin(a1)} A${r} ${r} 0 0 1 ${r * Math.cos(a2)} ${r * Math.sin(a2)} Z`;
  }

  protected spin(): void {
    const index = Math.floor(Math.random() * WHEEL.length);
    // la part « index » doit finir sous l'aiguille (en haut)
    const target = 360 * 5 + (360 - (index * 60 + 30));
    this.spinning.set(true);
    this.angle.set(this.angle() - (this.angle() % 360) + target);
    setTimeout(() => { this.spinning.set(false); this.picked.set(WHEEL[index]); }, 2700);
  }
}
