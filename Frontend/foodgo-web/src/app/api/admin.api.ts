import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { mock } from './mock';

/**
 * Statistiques et listes de l'espace admin.
 * Pour l'instant des données d'exemple : plus tard, chaque chiffre pourra venir
 * du service concerné (order-service, delivery-service…) ou de la Gateway.
 */
const USE_MOCK = true;

export interface AdminStats {
  orders: number; ordersTrend: string;
  revenue: number; avgBasket: number;
  activeCouriers: number; pausedCouriers: number;
  avgTime: number;
  perHour: { hour: string; count: number }[];
  topRestaurants: { name: string; orders: number }[];
}

export type CourierState = 'DISPO' | 'EN_COURSE' | 'PAUSE' | 'HORS_LIGNE';
export interface Courier { id: number; name: string; zone: string; vehicle: string; state: CourierState; today: number; rating: number; }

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
  { id: 4, name: 'Nour Hamdi', zone: 'Menzah', vehicle: 'Moto', state: 'PAUSE', today: 6, rating: 4.7 },
  { id: 5, name: 'Aziz Mansour', zone: 'Ariana centre', vehicle: 'Scooter', state: 'EN_COURSE', today: 4, rating: 4.5 },
  { id: 6, name: 'Hela Gharbi', zone: 'Ennasr', vehicle: 'Vélo', state: 'HORS_LIGNE', today: 0, rating: 4.9 },
];

@Injectable({ providedIn: 'root' })
export class AdminApi {
  private readonly http = inject(HttpClient);

  stats(): Observable<AdminStats> {
    return USE_MOCK ? mock(STATS) : this.http.get<AdminStats>('/api/admin/stats');
  }

  couriers(): Observable<Courier[]> {
    return USE_MOCK ? mock(COURIERS) : this.http.get<Courier[]>('/api/couriers');
  }
}
