import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import Keycloak from 'keycloak-js';
import { io, type Socket } from 'socket.io-client';
import { ChatMessage, Reclamation, ReclamationStatus } from '../api/models';

/** Ce que reclamation-service pousse en temps réel dans le chat d'une réclamation. */
export type ChatEvent =
  | { kind: 'message'; reclamationId: number; message: ChatMessage }
  | { kind: 'updated'; reclamationId: number; message: ChatMessage }
  | { kind: 'deleted'; reclamationId: number; messageId: number }
  | { kind: 'status'; reclamationId: number; status: ReclamationStatus };

/** Applique une modification ou une suppression de message à la liste des réclamations. */
export function applyMessageChange(list: Reclamation[], e: Extract<ChatEvent, { kind: 'updated' | 'deleted' }>): Reclamation[] {
  return list.map((r) => {
    if (r.id !== e.reclamationId) return r;
    const messages = e.kind === 'deleted'
      ? r.messages.filter((m) => m.id !== e.messageId)
      : r.messages.map((m) => (m.id === e.message.id ? { ...m, text: e.message.text, edited: true } : m));
    return { ...r, messages };
  });
}

/**
 * Chat en temps réel avec reclamation-service (Socket.IO) — Malek Knani.
 * Une seule connexion pour toute l'appli, protégée par le token Keycloak.
 * Chemin /api/reclamations/socket.io : passe par le proxy Angular (ws: true) et par l'API Gateway.
 */
@Injectable({ providedIn: 'root' })
export class ReclamationChatService {
  private readonly keycloak = inject(Keycloak);
  private socket?: Socket;

  private connection(): Socket {
    this.socket ??= io({
      path: '/api/reclamations/socket.io',
      // Fonction appelée à chaque (re)connexion : on envoie toujours un token frais
      auth: (cb) => {
        this.keycloak.updateToken(30).catch(() => undefined).finally(() => cb({ token: this.keycloak.token }));
      },
    });
    return this.socket;
  }

  /** Écoute le chat d'une réclamation tant qu'on est abonné. */
  watch(reclamationId: number): Observable<ChatEvent> {
    return new Observable<ChatEvent>((subscriber) => {
      const s = this.connection();
      const toMessage = (m: ChatMessage): ChatMessage => ({ id: m.id, from: m.from, text: m.text, at: m.at, edited: m.edited });
      const join = () => s.emit('join', { reclamationId });
      const onMessage = (m: ChatMessage & { reclamationId: number }) => {
        if (m.reclamationId === reclamationId) {
          subscriber.next({ kind: 'message', reclamationId, message: toMessage(m) });
        }
      };
      const onUpdated = (m: ChatMessage & { reclamationId: number }) => {
        if (m.reclamationId === reclamationId) subscriber.next({ kind: 'updated', reclamationId, message: toMessage(m) });
      };
      const onDeleted = (e: { reclamationId: number; id: number }) => {
        if (e.reclamationId === reclamationId) subscriber.next({ kind: 'deleted', reclamationId, messageId: e.id });
      };
      const onStatus = (e: { reclamationId: number; status: ReclamationStatus }) => {
        if (e.reclamationId === reclamationId) subscriber.next({ kind: 'status', reclamationId, status: e.status });
      };

      s.on('connect', join); // rejoindre aussi après une reconnexion
      s.on('message', onMessage);
      s.on('message.updated', onUpdated);
      s.on('message.deleted', onDeleted);
      s.on('status', onStatus);
      if (s.connected) join();

      return () => {
        s.emit('leave', { reclamationId });
        s.off('connect', join);
        s.off('message', onMessage);
        s.off('message.updated', onUpdated);
        s.off('message.deleted', onDeleted);
        s.off('status', onStatus);
      };
    });
  }
}
