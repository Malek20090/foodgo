import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { CreateOrderRequest, Order, OrderStatus, StatusHistory } from './models';

/**
 * order-service (port 8082) — VRAI service, déjà terminé (Mohamed Malek Tebbini).
 * Le token Keycloak est ajouté automatiquement (voir app.config.ts).
 */
@Injectable({ providedIn: 'root' })
export class OrderApi {
  private readonly http = inject(HttpClient);
  private readonly url = '/api/orders';

  create(body: CreateOrderRequest): Observable<Order> {
    return this.http.post<Order>(this.url, body);
  }

  mine(): Observable<Order[]> {
    return this.http.get<Order[]>(`${this.url}/me`);
  }

  get(id: number): Observable<Order> {
    return this.http.get<Order>(`${this.url}/${id}`);
  }

  byRestaurant(restaurantId: number): Observable<Order[]> {
    return this.http.get<Order[]>(`${this.url}/restaurant/${restaurantId}`);
  }

  /** ADMIN seulement. */
  all(): Observable<Order[]> {
    return this.http.get<Order[]>(this.url);
  }

  updateStatus(id: number, status: OrderStatus): Observable<Order> {
    return this.http.patch<Order>(`${this.url}/${id}/status`, { status });
  }

  /** Historique des statuts (qui, quand) pour la timeline du suivi. */
  history(id: number): Observable<StatusHistory[]> {
    return this.http.get<StatusHistory[]>(`${this.url}/${id}/history`);
  }

  cancel(id: number): Observable<Order> {
    return this.http.patch<Order>(`${this.url}/${id}/cancel`, {});
  }
}
