import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, forkJoin, map, of } from 'rxjs';
import { mock } from './mock';
import { Order } from './models';
import { OrderApi } from './order.api';
import { RestaurantApi } from './restaurant.api';

/**
 * Statistiques et listes de l'espace admin.
 * Pas de service dédié : les chiffres sont calculés à partir des vrais services
 * (order-service pour les commandes, restaurant-service pour les noms,
 * delivery-service pour les livreurs), tous appelés via la Gateway.
 */
const USE_MOCK = false;

export interface AdminStats {
  orders: number; ordersTrend: string;
  revenue: number; avgBasket: number;
  activeCouriers: number; pausedCouriers: number;
  avgTime: number;
  perHour: { hour: string; count: number }[];
  topRestaurants: { name: string; orders: number }[];
}

export type CourierState = 'DISPO' | 'EN_COURSE' | 'PAUSE' | 'HORS_LIGNE';
export interface Courier { id: number; name: string; zone: string; vehicle: string; state: CourierState; today: number; rating: number | null; }

/** Réponse de GET /api/couriers (delivery-service). */
interface CourierDto { id: number; userId: string | null; name: string; phone: string | null; available: boolean; busy?: boolean; today?: number; }

const STATS: AdminStats = {
  orders: 254, ordersTrend: '+12 % vs hier',
  revenue: 6980, avgBasket: 27.5,
  activeCouriers: 18, pausedCouriers: 4,
  avgTime: 31,
  perHour: [
    { hour: '11h', count: 8 }, { hour: '12h', count: 22 }, { hour: '13h', count: 31 }, { hour: '14h', count: 18 },
    { hour: '15h', count: 9 }, { hour: '16h', count: 7 }, { hour: '17h', count: 11 }, { hour: '18h', count: 19 },
    { hour: '19h', count: 34 }, { hour: '20h', count: 61 }, { hour: '21h', count: 52 }, { hour: '22h', count: 40 }, { hour: '23h', count: 17 },
  ],
  topRestaurants: [
    { name: 'Pizza Napoli', orders: 71 }, { name: 'Dar Lablabi', orders: 58 }, { name: 'Burger Lab', orders: 44 }, { name: 'Green Bowl', orders: 26 },
  ],
};

const COURIERS: Courier[] = [
  { id: 1, name: 'Sami Ben Ali', zone: 'Cité Ettadhamen', vehicle: 'Scooter', state: 'EN_COURSE', today: 5, rating: 4.9 },
  { id: 2, name: 'Yosra Trabelsi', zone: 'Ariana centre', vehicle: 'Vélo', state: 'DISPO', today: 7, rating: 4.8 },
  { id: 3, name: 'Karim Jaziri', zone: 'Ennasr', vehicle: 'Scooter', state: 'DISPO', today: 3, rating: 4.6 },
];

/** Les dates de order-service sont en UTC sans fuseau : on ajoute « Z ». */
function toDate(s: string): Date {
  return new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(s) ? s : s + 'Z');
}

function sameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/** Commandes réellement payées (on exclut CREATED et CANCELLED). */
const PAID = new Set(['PAID', 'ACCEPTED', 'PREPARING', 'READY', 'PICKED_UP', 'DELIVERED']);

@Injectable({ providedIn: 'root' })
export class AdminApi {
  private readonly http = inject(HttpClient);
  private readonly orderApi = inject(OrderApi);
  private readonly restaurantApi = inject(RestaurantApi);

  private rawCouriers(): Observable<CourierDto[]> {
    return this.http.get<CourierDto[]>('/api/couriers').pipe(catchError(() => of([])));
  }

  stats(): Observable<AdminStats> {
    if (USE_MOCK) return mock(STATS);
    return forkJoin({
      orders: this.orderApi.all().pipe(catchError(() => of([] as Order[]))),
      names: this.restaurantApi.names().pipe(catchError(() => of({} as Record<number, string | undefined>))),
      couriers: this.rawCouriers(),
    }).pipe(map(({ orders, names, couriers }) => this.compute(orders, names, couriers)));
  }

  private compute(orders: Order[], names: Record<number, string | undefined>, couriers: CourierDto[]): AdminStats {
    const now = new Date();
    const yesterday = new Date(now.getTime() - 86_400_000);
    const valid = orders.filter((o) => o.status !== 'CANCELLED');
    const today = valid.filter((o) => sameDay(toDate(o.createdAt), now));
    const yest = valid.filter((o) => sameDay(toDate(o.createdAt), yesterday)).length;

    const paid = valid.filter((o) => PAID.has(o.status));
    const revenue = paid.reduce((s, o) => s + o.totalAmount, 0);

    const delivered = valid.filter((o) => o.status === 'DELIVERED');
    const avgTime = delivered.length
      ? Math.round(delivered.reduce((s, o) => s + (toDate(o.updatedAt).getTime() - toDate(o.createdAt).getTime()), 0) / delivered.length / 60_000)
      : 0;

    // Commandes du jour par heure : de 8h à 23h (élargi si une commande tombe en dehors).
    const hours = today.map((o) => toDate(o.createdAt).getHours());
    const from = Math.min(8, ...hours);
    const to = Math.max(23, ...hours);
    const perHour = [];
    for (let h = from; h <= to; h++) perHour.push({ hour: h + 'h', count: hours.filter((x) => x === h).length });

    // Top restos : tous les restaurants connus, triés par nombre de commandes.
    const count: Record<number, number> = {};
    for (const id of Object.keys(names)) count[+id] = 0;
    for (const o of valid) count[o.restaurantId] = (count[o.restaurantId] ?? 0) + 1;
    const topRestaurants = Object.entries(count)
      .map(([id, n]) => ({ name: names[+id] ?? 'Restaurant ' + id, orders: n }))
      .sort((a, b) => b.orders - a.orders)
      .slice(0, 4);

    const trend = yest ? `${today.length >= yest ? '+' : ''}${Math.round(((today.length - yest) / yest) * 100)} % vs hier` : `dont ${today.length} aujourd'hui`;

    return {
      orders: valid.length,
      ordersTrend: trend,
      revenue: Math.round(revenue * 1000) / 1000,
      avgBasket: paid.length ? Math.round((revenue / paid.length) * 100) / 100 : 0,
      activeCouriers: couriers.filter((c) => c.available).length,
      pausedCouriers: couriers.filter((c) => !c.available).length,
      avgTime,
      perHour,
      topRestaurants,
    };
  }

  couriers(): Observable<Courier[]> {
    if (USE_MOCK) return mock(COURIERS);
    return this.rawCouriers().pipe(
      map((list) =>
        list.map((c) => ({
          id: c.id,
          name: c.name,
          zone: '—',
          vehicle: '—',
          state: c.busy ? 'EN_COURSE' : c.available ? 'DISPO' : 'HORS_LIGNE',
          today: c.today ?? 0,
          rating: null,
        })),
      ),
    );
  }
}
