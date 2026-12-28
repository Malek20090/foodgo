import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AppNotification } from './models';
import { mock } from './mock';

/**
 * notification-service (port 8087) — travail de groupe.
 * USE_MOCK = true : données fausses, pour travailler sans le service.
 */
const USE_MOCK = false;

const ago = (min: number) => new Date(Date.now() - min * 60000).toISOString();
const LIST: AppNotification[] = [
  { id: 3, title: 'Ta commande est en route', body: 'Sami arrive dans 12 minutes.', read: false, createdAt: ago(2) },
  { id: 2, title: 'Commande acceptée', body: 'Pizza Napoli prépare ta commande.', read: false, createdAt: ago(14) },
  { id: 1, title: 'Bienvenue sur FoodGo', body: 'Livraison offerte dès 40 DT.', read: true, createdAt: ago(600) },
];

@Injectable({ providedIn: 'root' })
export class NotificationApi {
  private readonly http = inject(HttpClient);

  mine(): Observable<AppNotification[]> {
    return USE_MOCK ? mock(LIST, 200) : this.http.get<AppNotification[]>('/api/notifications/me');
  }

  read(id: number): Observable<unknown> {
    if (USE_MOCK) LIST.filter((n) => n.id === id).forEach((n) => (n.read = true));
    return USE_MOCK ? mock({}) : this.http.patch(`/api/notifications/${id}/read`, {});
  }

  readAll(): Observable<unknown> {
    if (USE_MOCK) LIST.forEach((n) => (n.read = true));
    return USE_MOCK ? mock({}) : this.http.patch('/api/notifications/me/read-all', {});
  }
}
