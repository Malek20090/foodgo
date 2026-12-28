import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Reclamation } from './entities/reclamation.entity.js';
import { Message } from './entities/message.entity.js';
import { MessageSender, ReclamationStatus } from './entities/enums.js';
import { CreateReclamationDto } from './dto/create-reclamation.dto.js';
import type { AuthenticatedUser } from '../common/authenticated-user.js';
import { OrderClient } from '../order/order.client.js';
import { ReclamationEventPublisher } from '../messaging/reclamation-event.publisher.js';
import { ChatNotifier } from '../chat/chat.notifier.js';

// Changements de statut autorisés
const TRANSITIONS: Record<ReclamationStatus, ReclamationStatus[]> = {
  [ReclamationStatus.OUVERTE]: [ReclamationStatus.EN_COURS, ReclamationStatus.REJETEE],
  [ReclamationStatus.EN_COURS]: [ReclamationStatus.RESOLUE, ReclamationStatus.REJETEE],
  [ReclamationStatus.RESOLUE]: [],
  [ReclamationStatus.REJETEE]: [],
};

@Injectable()
export class ReclamationService {
  constructor(
    @InjectRepository(Reclamation) private readonly reclamations: Repository<Reclamation>,
    @InjectRepository(Message) private readonly messages: Repository<Message>,
    private readonly orders: OrderClient,
    private readonly events: ReclamationEventPublisher,
    private readonly chat: ChatNotifier,
  ) {}

  /** CLIENT : créer une réclamation sur une de ses commandes */
  async create(dto: CreateReclamationDto, user: AuthenticatedUser) {
    // 1. La commande existe-t-elle et appartient-elle au client ? (appel à order-service)
    await this.orders.assertOrderBelongsTo(dto.orderId, user);

    // 2. Pas deux réclamations ouvertes sur la même commande
    const active = await this.reclamations.findOne({
      where: {
        orderId: dto.orderId,
        clientId: user.sub,
        status: In([ReclamationStatus.OUVERTE, ReclamationStatus.EN_COURS]),
      },
    });
    if (active) {
      throw new ConflictException(`Une réclamation est déjà ouverte pour la commande ${dto.orderId}`);
    }
    const saved = await this.reclamations.save(
      this.reclamations.create({ orderId: dto.orderId, type: dto.type, clientId: user.sub, messages: [] }),
    );
    // 3. Prévenir les autres services (RabbitMQ)
    await this.events.publish('reclamation.created', saved);
    return this.toResponse(saved);
  }

  /** CLIENT : mes réclamations */
  async findMine(user: AuthenticatedUser) {
    const list = await this.reclamations.find({
      where: { clientId: user.sub },
      relations: { messages: true },
      order: { createdAt: 'DESC' },
    });
    return list.map((r) => this.toResponse(r));
  }

  /** ADMIN : toutes les réclamations (filtre optionnel par statut) */
  async findAll(status?: ReclamationStatus) {
    const list = await this.reclamations.find({
      where: status ? { status } : {},
      relations: { messages: true },
      order: { createdAt: 'DESC' },
    });
    return list.map((r) => this.toResponse(r));
  }

  /** Propriétaire ou ADMIN : le détail d'une réclamation */
  async findOne(id: number, user: AuthenticatedUser) {
    return this.toResponse(await this.getAllowed(id, user));
  }

  /** ADMIN : changer le statut */
  async updateStatus(id: number, status: ReclamationStatus) {
    const r = await this.reclamations.findOne({ where: { id }, relations: { messages: true } });
    if (!r) throw new NotFoundException(`Réclamation ${id} introuvable`);
    if (!TRANSITIONS[r.status].includes(status)) {
      throw new ConflictException(`Passage de ${r.status} à ${status} interdit`);
    }
    const previous = r.status;
    r.status = status;
    const saved = await this.reclamations.save(r);
    // Prévenir les autres services (ex. payment-service rembourse si RESOLUE)
    await this.events.publish('reclamation.status.changed', saved, previous);
    // Prévenir en temps réel les personnes qui ont le chat ouvert
    this.chat.status(saved.id, saved.status);
    return this.toResponse(saved);
  }

  /** Propriétaire ou ADMIN : envoyer un message dans le chat */
  async addMessage(id: number, text: string, user: AuthenticatedUser) {
    const r = await this.getAllowed(id, user);
    this.assertChatOpen(r);
    const msg = await this.messages.save(
      this.messages.create({
        from: this.isAdmin(user) ? MessageSender.SUPPORT : MessageSender.CLIENT,
        senderId: user.sub,
        text,
        edited: false,
        reclamation: { id: r.id } as Reclamation,
      }),
    );
    const response = this.toMessage(msg);
    // Temps réel : le message apparaît tout de suite chez l'autre personne
    this.chat.message({ reclamationId: r.id, ...response });
    return response;
  }

  /** L'auteur corrige son message (tant que la réclamation n'est pas clôturée) */
  async updateMessage(id: number, messageId: number, text: string, user: AuthenticatedUser) {
    const msg = await this.getOwnMessage(id, messageId, user);
    await this.messages.update(messageId, { text, edited: true });
    const response = this.toMessage({ ...msg, text, edited: true });
    this.chat.messageUpdated({ reclamationId: id, ...response });
    return response;
  }

  /** L'auteur supprime son message (tant que la réclamation n'est pas clôturée) */
  async deleteMessage(id: number, messageId: number, user: AuthenticatedUser) {
    await this.getOwnMessage(id, messageId, user);
    await this.messages.delete(messageId);
    this.chat.messageDeleted(id, messageId);
  }

  // ---------- outils internes ----------

  private assertChatOpen(r: Reclamation) {
    if (r.status === ReclamationStatus.RESOLUE || r.status === ReclamationStatus.REJETEE) {
      throw new ConflictException('Réclamation clôturée : le chat est en lecture seule');
    }
  }

  /** Le message existe dans cette réclamation (404), il est à moi (403) et le chat est ouvert (409) */
  private async getOwnMessage(id: number, messageId: number, user: AuthenticatedUser) {
    const r = await this.getAllowed(id, user);
    const msg = r.messages.find((m) => m.id === messageId);
    if (!msg) throw new NotFoundException(`Message ${messageId} introuvable`);
    if (msg.senderId !== user.sub) throw new ForbiddenException("Ce message n'est pas le vôtre");
    this.assertChatOpen(r);
    return msg;
  }

  private toMessage(m: Message) {
    return { id: m.id, from: m.from, text: m.text, at: m.at.toISOString(), edited: m.edited };
  }

  private isAdmin(user: AuthenticatedUser) {
    return user.roles.includes('ADMIN');
  }

  /** Charge la réclamation et vérifie que l'utilisateur y a droit (404 / 403) */
  private async getAllowed(id: number, user: AuthenticatedUser) {
    const r = await this.reclamations.findOne({ where: { id }, relations: { messages: true } });
    if (!r) throw new NotFoundException(`Réclamation ${id} introuvable`);
    if (!this.isAdmin(user) && r.clientId !== user.sub) {
      throw new ForbiddenException("Cette réclamation n'est pas la vôtre");
    }
    return r;
  }

  /** Format JSON attendu par le front */
  private toResponse(r: Reclamation) {
    return {
      id: r.id,
      orderId: r.orderId,
      type: r.type,
      status: r.status,
      createdAt: r.createdAt.toISOString(),
      messages: (r.messages ?? [])
        .sort((a, b) => a.at.getTime() - b.at.getTime())
        .map((m) => this.toMessage(m)),
    };
  }
}
