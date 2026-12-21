import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Review } from './models';
import { mock } from './mock';

/**
 * review-service (port 8086) — Ezdin Jlidi.
 * ➜ Quand ton service tourne : passe USE_MOCK à false.
 */
const USE_MOCK = false;

const LIST: Review[] = [
  { id: 1, orderId: 1042, restaurantId: 1, rating: 5, comment: 'Pizza encore chaude, livreur super sympa !' },
  { id: 2, orderId: 1039, restaurantId: 3, rating: 4, comment: 'Lablabi top, un peu de retard.' },
  { id: 3, orderId: 1036, restaurantId: 2, rating: 2, comment: 'Frites froides à l\'arrivée.' },
  { id: 4, orderId: 1031, restaurantId: 4, rating: 5, comment: 'Bowl très frais, je recommande.' },
  { id: 5, orderId: 1027, restaurantId: 1, rating: 3, comment: 'Bon mais il manquait le Coca.' },
];

@Injectable({ providedIn: 'root' })
export class ReviewApi {
  private readonly http = inject(HttpClient);

  create(review: Review): Observable<Review> {
    if (USE_MOCK) LIST.unshift({ ...review, id: Date.now() % 10000 });
    return USE_MOCK ? mock({ ...review, id: Date.now() }) : this.http.post<Review>('/api/reviews', review);
  }

  /** ADMIN : tous les avis. */
  all(): Observable<Review[]> {
    return USE_MOCK ? mock(LIST) : this.http.get<Review[]>('/api/reviews');
  }
}
