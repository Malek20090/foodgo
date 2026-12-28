import { Injectable, Logger, type OnModuleDestroy } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { connect, type Channel, type ChannelModel } from 'amqplib';
import { getNumber, getString } from '../config/settings.js';
import type { Reclamation } from '../reclamation/entities/reclamation.entity.js';

// Exchange "topic" partagé par tous les microservices FoodGo (même nom que dans order-service)
export const EXCHANGE = 'foodgo.events';

export type ReclamationEventType = 'reclamation.created' | 'reclamation.status.changed';

/** Message JSON publié sur RabbitMQ (même style que OrderEvent d'order-service) */
export interface ReclamationEvent {
  eventId: string; // UUID : permet aux consommateurs d'ignorer un message reçu deux fois
  type: ReclamationEventType; // sert aussi de routing key
  reclamationId: number;
  orderId: number;
  clientId: string;
  reclamationType: string; // ex. "Plat manquant"
  status: string; // OUVERTE, EN_COURS, RESOLUE, REJETEE
  previousStatus: string | null; // ancien statut (null pour reclamation.created)
  occurredAt: string; // date ISO
}

/**
 * Publie les événements de réclamation sur RabbitMQ.
 * Adresse : spring.rabbitmq.host / port (config-repo/application.yml, via le Config Server).
 * Si RabbitMQ est éteint, on écrit un avertissement mais la réclamation n'est PAS bloquée.
 */
@Injectable()
export class ReclamationEventPublisher implements OnModuleDestroy {
  private readonly logger = new Logger(ReclamationEventPublisher.name);
  private connection?: ChannelModel;
  private channel?: Channel;

  /** Se connecte au 1er envoi, puis réutilise la connexion (reconnexion si elle tombe) */
  private async getChannel(): Promise<Channel> {
    if (this.channel) return this.channel;

    const host = getString('spring.rabbitmq.host', 'localhost');
    const port = getNumber('spring.rabbitmq.port', 5672);
    const user = getString('spring.rabbitmq.username', 'guest');
    const pass = getString('spring.rabbitmq.password', 'guest');

    const connection = await connect({ hostname: host, port, username: user, password: pass });
    const channel = await connection.createChannel();
    // durable = l'exchange survit à un redémarrage de RabbitMQ (comme dans order-service)
    await channel.assertExchange(EXCHANGE, 'topic', { durable: true });

    // Si la connexion se coupe, on oublie le canal : le prochain envoi se reconnectera
    const reset = () => {
      this.connection = undefined;
      this.channel = undefined;
    };
    connection.on('close', reset);
    connection.on('error', (e: Error) => this.logger.warn(`Connexion RabbitMQ perdue : ${e.message}`));

    this.logger.log(`Connecté à RabbitMQ ${host}:${port}, exchange "${EXCHANGE}"`);
    this.connection = connection;
    this.channel = channel;
    return channel;
  }

  /** Construit et publie l'événement. Ne lève jamais d'erreur. */
  async publish(type: ReclamationEventType, r: Reclamation, previousStatus: string | null = null): Promise<void> {
    const event: ReclamationEvent = {
      eventId: randomUUID(),
      type,
      reclamationId: r.id,
      orderId: r.orderId,
      clientId: r.clientId,
      reclamationType: r.type,
      status: r.status,
      previousStatus,
      occurredAt: new Date().toISOString(),
    };

    try {
      const channel = await this.getChannel();
      channel.publish(EXCHANGE, type, Buffer.from(JSON.stringify(event)), {
        contentType: 'application/json',
        persistent: true, // le message est gardé sur disque
        messageId: event.eventId,
      });
      this.logger.log(`Événement publié : ${type} (réclamation ${r.id}, statut ${r.status})`);
    } catch (e) {
      this.logger.warn(`RabbitMQ indisponible, événement ${type} non publié : ${String(e)}`);
    }
  }

  async onModuleDestroy() {
    await this.connection?.close().catch(() => undefined);
  }
}
