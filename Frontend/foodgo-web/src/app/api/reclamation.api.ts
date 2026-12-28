import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ChatMessage, Reclamation, ReclamationStatus } from './models';
import { mock } from './mock';

/**
 * reclamation-service + chat (port 8088, NestJS) — Malek Knani, déjà branché.
 * ➜ Remettre USE_MOCK à true pour tester le front sans reclamation-service (ni MySQL).
 */
const USE_MOCK = false;

const now = () => new Date().toISOString();
const LIST: Reclamation[] = [
  { id: 208, orderId: 1042, type: 'Plat manquant', status: 'OUVERTE', createdAt: now(), messages: [
    { from: 'SUPPORT', text: 'Salut ! Je suis Inès. Que s\'est-il passé avec ta commande ?', at: now() },
  ] },
  { id: 201, orderId: 1031, type: 'Retard de livraison', status: 'EN_COURS', createdAt: now(), messages: [] },
  { id: 197, orderId: 1027, type: 'Mauvaise commande', status: 'RESOLUE', createdAt: now(), messages: [] },
];

const AUTO: Record<string, string> = {
  'Commande en retard': 'Ton livreur est à 5 minutes, je garde un œil dessus.',
  'Plat manquant': 'C\'est noté : on te rembourse le plat manquant sur ta carte.',
  'Mauvais plat': 'On te renvoie le bon plat, livraison offerte.',
};

@Injectable({ providedIn: 'root' })
export class ReclamationApi {
  private readonly http = inject(HttpClient);

  mine(): Observable<Reclamation[]> {
    return USE_MOCK ? mock(LIST.slice(0, 1)) : this.http.get<Reclamation[]>('/api/reclamations/me');
  }

  /** ADMIN */
  all(): Observable<Reclamation[]> {
    return USE_MOCK ? mock(LIST) : this.http.get<Reclamation[]>('/api/reclamations');
  }

  create(orderId: number, type: string): Observable<Reclamation> {
    const r: Reclamation = { id: Date.now() % 1000, orderId, type, status: 'OUVERTE', createdAt: now(), messages: [
      { from: 'SUPPORT', text: 'Bien reçu ! Inès va s\'occuper de ta réclamation.', at: now() },
    ] };
    if (USE_MOCK) LIST.unshift(r);
    return USE_MOCK ? mock(r) : this.http.post<Reclamation>('/api/reclamations', { orderId, type });
  }

  send(id: number, text: string): Observable<ChatMessage> {
    return USE_MOCK
      ? mock({ from: 'SUPPORT' as const, text: AUTO[text] ?? 'Merci, je regarde ça tout de suite.', at: now() }, 1400)
      : this.http.post<ChatMessage>(`/api/reclamations/${id}/messages`, { text });
  }

  /** Modifier son propre message (403 si ce n'est pas le sien, 409 si le chat est fermé) */
  editMessage(id: number, messageId: number, text: string): Observable<ChatMessage> {
    return this.http.patch<ChatMessage>(`/api/reclamations/${id}/messages/${messageId}`, { text });
  }

  deleteMessage(id: number, messageId: number): Observable<void> {
    return this.http.delete<void>(`/api/reclamations/${id}/messages/${messageId}`);
  }

  updateStatus(id: number, status: ReclamationStatus): Observable<Reclamation | undefined> {
    if (USE_MOCK) {
      const r = LIST.find((x) => x.id === id);
      if (r) r.status = status;
      return mock(r);
    }
    return this.http.patch<Reclamation>(`/api/reclamations/${id}/status`, { status });
  }
}
