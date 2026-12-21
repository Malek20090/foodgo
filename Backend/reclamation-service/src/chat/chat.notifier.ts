import { Injectable } from '@nestjs/common';
import type { Server } from 'socket.io';

/** Nom de la "salle" Socket.IO d'une réclamation : seuls ses participants la rejoignent */
export const roomOf = (reclamationId: number) => `reclamation:${reclamationId}`;

export interface ChatMessagePayload {
  reclamationId: number;
  from: string; // CLIENT ou SUPPORT
  text: string;
  at: string;
}

/**
 * Pousse les nouveautés aux personnes connectées en temps réel.
 * Le serveur Socket.IO est donné par ChatGateway au démarrage.
 * (Classe séparée pour éviter une dépendance circulaire service <-> gateway.)
 */
@Injectable()
export class ChatNotifier {
  server?: Server;

  /** Nouveau message dans le chat d'une réclamation -> évènement "message" */
  message(payload: ChatMessagePayload) {
    this.server?.to(roomOf(payload.reclamationId)).emit('message', payload);
  }

  /** Changement de statut -> évènement "status" */
  status(reclamationId: number, status: string) {
    this.server?.to(roomOf(reclamationId)).emit('status', { reclamationId, status });
  }
}
