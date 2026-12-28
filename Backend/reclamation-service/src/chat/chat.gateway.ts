import { HttpException, Logger } from '@nestjs/common';
import {
  ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer,
  type OnGatewayConnection, type OnGatewayInit,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import { verifyToken } from '../common/jwt.js';
import type { AuthenticatedUser } from '../common/authenticated-user.js';
import { ReclamationService } from '../reclamation/reclamation.service.js';
import { ChatNotifier, roomOf } from './chat.notifier.js';

/** Réponse renvoyée au client (accusé de réception Socket.IO) */
type Ack = { ok: true; data?: unknown } | { ok: false; error: string };

function toAck(e: unknown): Ack {
  const error = e instanceof HttpException ? e.message : 'Erreur interne';
  return { ok: false, error };
}

/**
 * Chat en temps réel (Socket.IO).
 *
 * Connexion (front) :
 *   io('http://localhost:8088', { path: '/api/reclamations/socket.io', auth: { token: '<JWT Keycloak>' } })
 * Le chemin commence par /api/reclamations : il passe donc aussi par l'API Gateway (route /api/reclamations/**).
 *
 * Évènements envoyés par le client :
 *   "join"    { reclamationId }        -> rejoindre le chat (propriétaire ou ADMIN uniquement)
 *   "leave"   { reclamationId }
 *   "message" { reclamationId, text }  -> envoyer un message (même règles que POST /{id}/messages)
 * Évènements reçus :
 *   "message"         { reclamationId, id, from, text, at, edited }
 *   "message.updated" { reclamationId, id, from, text, at, edited }  (modifié via PATCH /{id}/messages/{messageId})
 *   "message.deleted" { reclamationId, id }                          (supprimé via DELETE /{id}/messages/{messageId})
 *   "status"  { reclamationId, status }
 */
@WebSocketGateway({ path: '/api/reclamations/socket.io', cors: { origin: true, credentials: true } })
export class ChatGateway implements OnGatewayInit, OnGatewayConnection {
  private readonly logger = new Logger(ChatGateway.name);

  @WebSocketServer() server!: Server;

  constructor(
    private readonly reclamations: ReclamationService,
    private readonly notifier: ChatNotifier,
  ) {}

  afterInit(server: Server) {
    this.notifier.server = server;
    this.logger.log('Chat temps réel prêt sur /api/reclamations/socket.io');
  }

  /** Vérifie le token Keycloak dès la connexion : sinon on coupe */
  async handleConnection(client: Socket) {
    const auth = client.handshake.auth as { token?: string };
    const header = client.handshake.headers.authorization;
    const token = auth.token ?? (header?.startsWith('Bearer ') ? header.slice(7) : undefined);
    try {
      if (!token) throw new Error('token manquant');
      client.data.user = await verifyToken(token);
    } catch (e) {
      client.emit('auth_error', { error: `Token invalide ou manquant (${String(e)})` });
      client.disconnect(true);
    }
  }

  @SubscribeMessage('join')
  async join(@ConnectedSocket() client: Socket, @MessageBody() body: { reclamationId: number }): Promise<Ack> {
    try {
      // findOne vérifie que l'utilisateur a le droit (404 / 403)
      const reclamation = await this.reclamations.findOne(Number(body?.reclamationId), this.user(client));
      await client.join(roomOf(reclamation.id));
      return { ok: true, data: reclamation };
    } catch (e) {
      return toAck(e);
    }
  }

  @SubscribeMessage('leave')
  async leave(@ConnectedSocket() client: Socket, @MessageBody() body: { reclamationId: number }): Promise<Ack> {
    await client.leave(roomOf(Number(body?.reclamationId)));
    return { ok: true };
  }

  @SubscribeMessage('message')
  async message(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { reclamationId: number; text: string },
  ): Promise<Ack> {
    const text = typeof body?.text === 'string' ? body.text.trim() : '';
    if (!text || text.length > 2000) return { ok: false, error: 'Le texte doit faire entre 1 et 2000 caractères' };
    try {
      // addMessage enregistre en base ET prévient la salle (via ChatNotifier)
      const msg = await this.reclamations.addMessage(Number(body.reclamationId), text, this.user(client));
      return { ok: true, data: msg };
    } catch (e) {
      return toAck(e);
    }
  }

  private user(client: Socket): AuthenticatedUser {
    return client.data.user as AuthenticatedUser;
  }
}
