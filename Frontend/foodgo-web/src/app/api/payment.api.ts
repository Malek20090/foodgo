import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Payment, PaymentMethod } from './models';
import { mock } from './mock';

/**
 * payment-service (port 8084) — travail de groupe.
 * ➜ Quand le service tourne : passe USE_MOCK à false.
 */
const USE_MOCK = true;

@Injectable({ providedIn: 'root' })
export class PaymentApi {
  private readonly http = inject(HttpClient);

  pay(orderId: number, amount: number, method: PaymentMethod): Observable<Payment> {
    return USE_MOCK
      ? mock({ id: Date.now(), orderId, amount, method, status: 'COMPLETED' as const }, 600)
      : this.http.post<Payment>('/api/payments', { orderId, method });
  }
}
