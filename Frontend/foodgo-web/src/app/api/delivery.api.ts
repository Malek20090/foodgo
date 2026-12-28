import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Delivery, DeliveryStatus } from './models';
import { mock } from './mock';

/**
 * delivery-service + tracking (port 8083) — Rania Kachroud.
 * ➜ Quand ton service tourne : passe USE_MOCK à false.
 */
const USE_MOCK = false;

const MINE: Delivery[] = [
  { id: 1, orderId: 1042, restaurantName: 'Pizza Napoli', address: 'Rue 7, Cité Ettadhamen', fee: 4, status: 'PICKED_UP', courierName: 'Sami' },
  { id: 2, orderId: 1047, restaurantName: 'Dar Lablabi', address: 'Av. de la Liberté, Ariana', fee: 3.5, status: 'ASSIGNED', courierName: 'Sami' },
  { id: 3, orderId: 1036, restaurantName: 'Burger Lab', address: 'Ennasr 2', fee: 4.5, status: 'DELIVERED', courierName: 'Sami' },
];

@Injectable({ providedIn: 'root' })
export class DeliveryApi {
  private readonly http = inject(HttpClient);

  mine(): Observable<Delivery[]> {
    return USE_MOCK ? mock(MINE) : this.http.get<Delivery[]>('/api/deliveries/me');
  }

  byOrder(orderId: number): Observable<Delivery> {
    return USE_MOCK
      ? mock({ id: 99, orderId, restaurantName: '', address: '', fee: 4, status: 'ON_THE_WAY' as DeliveryStatus, courierName: 'Sami' })
      : this.http.get<Delivery>(`/api/deliveries/order/${orderId}`);
  }

  updateStatus(id: number, status: DeliveryStatus): Observable<Delivery | undefined> {
    if (USE_MOCK) {
      const d = MINE.find((x) => x.id === id);
      if (d) d.status = status;
      return mock(d);
    }
    return this.http.patch<Delivery>(`/api/deliveries/${id}/status`, { status });
  }

  /** Gains de la semaine (lundi → dimanche) pour la page « Mes gains ». */
  earnings(): Observable<{ day: string; amount: number; count: number }[]> {
    const week = [
      { day: 'Lun', amount: 18, count: 4 }, { day: 'Mar', amount: 26.5, count: 6 }, { day: 'Mer', amount: 12, count: 3 },
      { day: 'Jeu', amount: 31, count: 7 }, { day: 'Ven', amount: 38.5, count: 9 }, { day: 'Sam', amount: 44, count: 10 },
      { day: 'Dim', amount: 22.5, count: 5 },
    ];
    return USE_MOCK ? mock(week) : this.http.get<{ day: string; amount: number; count: number }[]>('/api/deliveries/me/earnings');
  }

  get(id: number): Observable<Delivery | undefined> {
    return USE_MOCK ? mock(MINE.find((d) => d.id === id)) : this.http.get<Delivery>(`/api/deliveries/${id}`);
  }

  setAvailability(available: boolean): Observable<{ available: boolean }> {
    return USE_MOCK ? mock({ available }) : this.http.patch<{ available: boolean }>('/api/couriers/me/availability', { available });
  }
}
