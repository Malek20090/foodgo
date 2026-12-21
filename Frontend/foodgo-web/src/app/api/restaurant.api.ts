import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, filter, map, shareReplay } from 'rxjs';
import { Dish, Restaurant } from './models';
import { mock } from './mock';

/**
 * restaurant-service (port 8081) — Hanin Saidi.
 * ➜ Quand ton service tourne : passe USE_MOCK à false. Si ton JSON est différent, adapte les interfaces de models.ts.
 */
const USE_MOCK = false;

/** Mode mock : le restaurateur de test (resto1) gère Pizza Napoli. */
const MOCK_MY_RESTAURANT_ID = 1;

/** Mêmes ids et prix que le profil « mock » d'order-service, pour que les commandes passent. */
const RESTAURANTS: Restaurant[] = [
  { id: 1, name: 'Pizza Napoli', category: 'Pizza · Italien', city: 'Ariana', deliveryTime: '25–35 min', deliveryFee: 2.5, open: true, art: 'pizza', color: '#F4A261', tags: ['Pas cher', 'Entre amis'] },
  { id: 3, name: 'Dar Lablabi', category: 'Tunisien', city: 'Ariana', deliveryTime: '15–25 min', deliveryFee: 1.5, open: true, art: 'lablabi', color: '#FCE3D6', tags: ['Pressé', 'Pas cher'] },
  { id: 2, name: 'Burger Lab', category: 'Burger · Américain', city: 'Ennasr', deliveryTime: '20–30 min', deliveryFee: 3, open: true, art: 'burger', color: '#E4572E', tags: ['Entre amis', 'Pressé'] },
  { id: 4, name: 'Green Bowl', category: 'Healthy · Salades', city: 'Menzah', deliveryTime: '30–40 min', deliveryFee: 2, open: true, art: 'bowl', color: '#2B2D42', tags: ['Healthy'] },
];

const DISHES: Dish[] = [
  { id: 10, restaurantId: 1, name: 'Pizza Margherita', description: 'Tomate, mozzarella, basilic frais', price: 15.5, available: true, category: 'Pizzas', art: 'pizza' },
  { id: 13, restaurantId: 1, name: 'Pizza Neptune', description: 'Thon, olives, harissa douce', price: 17.5, available: true, category: 'Pizzas', art: 'pizza' },
  { id: 14, restaurantId: 1, name: 'Pizza 4 fromages', description: 'Mozzarella, gouda, emmental, bleu', price: 19, available: true, category: 'Pizzas', art: 'pizza' },
  { id: 12, restaurantId: 1, name: 'Pizza Végétarienne', description: 'Indisponible pour le moment', price: 16, available: false, category: 'Pizzas', art: 'pizza' },
  { id: 11, restaurantId: 1, name: 'Coca-Cola 33 cl', description: 'Bien frais', price: 3, available: true, category: 'Boissons', art: 'drink' },
  { id: 20, restaurantId: 2, name: 'Smash Burger', description: 'Double steak, cheddar, oignons', price: 18, available: true, category: 'Burgers', art: 'burger' },
  { id: 21, restaurantId: 2, name: 'Frites maison', description: 'Croustillantes, sel de mer', price: 5, available: true, category: 'Accompagnements', art: 'fries' },
  { id: 30, restaurantId: 3, name: 'Lablabi complet', description: 'Pois chiches, œuf, thon, harissa', price: 6.5, available: true, category: 'Plats', art: 'lablabi' },
  { id: 31, restaurantId: 3, name: 'Kafteji', description: 'Légumes frits, œuf, piment', price: 7, available: true, category: 'Plats', art: 'lablabi' },
  { id: 40, restaurantId: 4, name: 'Bowl poulet grillé', description: 'Quinoa, avocat, légumes croquants', price: 16, available: true, category: 'Bowls', art: 'bowl' },
  { id: 41, restaurantId: 4, name: 'Jus detox', description: 'Pomme, concombre, menthe', price: 6, available: true, category: 'Boissons', art: 'drink' },
];

@Injectable({ providedIn: 'root' })
export class RestaurantApi {
  private readonly http = inject(HttpClient);

  list(): Observable<Restaurant[]> {
    return USE_MOCK ? mock(RESTAURANTS) : this.http.get<Restaurant[]>('/api/restaurants');
  }

  get(id: number): Observable<Restaurant | undefined> {
    return USE_MOCK
      ? mock(RESTAURANTS.find((r) => r.id === id))
      : this.http.get<Restaurant>(`/api/restaurants/${id}`);
  }

  dishes(restaurantId: number): Observable<Dish[]> {
    return USE_MOCK
      ? mock(DISHES.filter((d) => d.restaurantId === restaurantId))
      : this.http.get<Dish[]>(`/api/restaurants/${restaurantId}/dishes`);
  }

  setAvailability(dishId: number, available: boolean): Observable<Dish | undefined> {
    if (USE_MOCK) {
      const d = DISHES.find((x) => x.id === dishId);
      if (d) d.available = available;
      return mock(d);
    }
    return this.http.patch<Dish>(`/api/dishes/${dishId}/availability`, { available });
  }

  /** Restaurateur : le(s) restaurant(s) du compte connecté (ownerUsername dans restaurant-service). */
  mine(): Observable<Restaurant[]> {
    return USE_MOCK
      ? mock(RESTAURANTS.filter((r) => r.id === MOCK_MY_RESTAURANT_ID))
      : this.http.get<Restaurant[]>('/api/restaurants/mine');
  }

  /** Id du restaurant du restaurateur connecté (le premier s'il en gère plusieurs). */
  private myId$?: Observable<number>;
  myRestaurantId(): Observable<number> {
    return (this.myId$ ??= this.mine().pipe(
      map((rs) => rs[0]?.id),
      filter((id): id is number => id != null),
      shareReplay(1),
    ));
  }

  /** Nom d'un restaurant à partir de son id (pour les écrans qui ne reçoivent que restaurantId). */
  names(): Observable<Record<number, string | undefined>> {
    return this.list().pipe(map((rs) => Object.fromEntries(rs.map((r) => [r.id, r.name]))));
  }

  /** Restaurateur : ajouter un plat. */
  addDish(dish: Omit<Dish, 'id'>): Observable<Dish> {
    if (USE_MOCK) {
      const created = { ...dish, id: Math.max(...DISHES.map((d) => d.id)) + 1 };
      DISHES.push(created);
      return mock(created);
    }
    return this.http.post<Dish>(`/api/restaurants/${dish.restaurantId}/dishes`, dish);
  }

  /** Restaurateur : modifier les infos de son restaurant (nom, horaires, ouvert/fermé…). */
  update(r: Restaurant): Observable<Restaurant> {
    if (USE_MOCK) {
      const i = RESTAURANTS.findIndex((x) => x.id === r.id);
      if (i >= 0) RESTAURANTS[i] = { ...r };
      return mock(r);
    }
    return this.http.put<Restaurant>(`/api/restaurants/${r.id}`, r);
  }

  /** Le « Top du quartier » de l'accueil. */
  topDish(): Observable<Dish> {
    return mock(DISHES[0]);
  }
}
