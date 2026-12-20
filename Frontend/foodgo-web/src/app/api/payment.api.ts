import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Payment, PaymentMethod } from './models';
import { mock } from './mock';

/**
 * payment-service (port 8084) — travail de groupe, déjà branché.
 * Le montant est lu par le service dans order-service : on n'envoie que la commande et le moyen de paiement.
 * ➜ Remettre USE_MOCK à true pour tester le front sans payment-service.
 */
const USE_MOCK = false;

@Injectable({ providedIn: 'root' })
export class PaymentApi {
  private readonly http = inject(HttpClient);

  pay(orderId: number, amount: number, method: PaymentMethod): Observable<Payment> {
    return USE_MOCK
      ? mock({ id: Date.now(), orderId, amount, method, status: 'COMPLETED' as const }, 600)
      : this.http.post<Payment>('/api/payments', { orderId, method });
  }
}
