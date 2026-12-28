import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import Keycloak from 'keycloak-js';

/** Ce que order-service pousse à chaque changement de statut. */
export interface StatusUpdate { orderId: number; status: string; occurredAt: string; }

/**
 * Suivi en temps réel : écoute GET /api/orders/{id}/stream (Server-Sent Events).
 * On utilise fetch (et pas EventSource) pour pouvoir envoyer le token Keycloak dans l'en-tête.
 * Si la connexion tombe, on se reconnecte toutes les 5 s.
 */
@Injectable({ providedIn: 'root' })
export class OrderStreamService {
  private readonly keycloak = inject(Keycloak);

  watch(orderId: number): Observable<StatusUpdate> {
    return new Observable<StatusUpdate>((subscriber) => {
      const controller = new AbortController();
      let stopped = false;

      const run = async () => {
        while (!stopped) {
          try {
            await this.keycloak.updateToken(30).catch(() => undefined);
            const res = await fetch(`/api/orders/${orderId}/stream`, {
              headers: { Authorization: `Bearer ${this.keycloak.token}`, Accept: 'text/event-stream' },
              signal: controller.signal,
            });
            if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
            const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
            let buffer = '';
            for (;;) {
              const { value, done } = await reader.read();
              if (done) break;
              buffer += value.replace(/\r\n/g, '\n');
              let end: number;
              while ((end = buffer.indexOf('\n\n')) >= 0) {
                const block = buffer.slice(0, end);
                buffer = buffer.slice(end + 2);
                const event = parse(block);
                if (event.name === 'status' && event.data) subscriber.next(JSON.parse(event.data) as StatusUpdate);
              }
            }
          } catch {
            if (stopped) return;
          }
          await new Promise((r) => setTimeout(r, 5000));
        }
      };
      void run();

      return () => {
        stopped = true;
        controller.abort();
      };
    });
  }
}

/** Un bloc SSE : lignes « event: … » et « data: … ». */
function parse(block: string): { name?: string; data?: string } {
  const out: { name?: string; data?: string } = {};
  for (const line of block.split('\n')) {
    if (line.startsWith('event:')) out.name = line.slice(6).trim();
    else if (line.startsWith('data:')) out.data = (out.data ?? '') + line.slice(5).trim();
  }
  return out;
}
