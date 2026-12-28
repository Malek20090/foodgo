import {
  ForbiddenException, Injectable, Logger, NotFoundException, ServiceUnavailableException,
} from '@nestjs/common';
import { findServiceUrl } from '../eureka.js';
import { getString } from '../config/settings.js';
import type { AuthenticatedUser } from '../common/authenticated-user.js';

/** Ce qu'on lit dans la réponse de GET /api/orders/{id} (order-service) */
export interface OrderInfo {
  id: number;
  clientId: string;
  status: string;
}

/**
 * Appel synchrone vers order-service (équivalent d'OpenFeign en Spring).
 * - L'adresse d'order-service est cherchée dans Eureka (ORDER-SERVICE),
 *   sinon on utilise reclamation.order-service-url (Config Server, défaut http://localhost:8082).
 * - Le token du client est transmis tel quel : order-service applique sa propre sécurité.
 */
@Injectable()
export class OrderClient {
  private readonly logger = new Logger(OrderClient.name);

  private baseUrl(): string {
    const fromEureka = findServiceUrl('ORDER-SERVICE');
    if (fromEureka) {
      this.logger.log(`order-service trouvé dans Eureka : ${fromEureka}`);
      return fromEureka;
    }
    const fallback = getString('reclamation.order-service-url', 'http://localhost:8082');
    this.logger.warn(`ORDER-SERVICE absent d'Eureka, adresse par défaut : ${fallback}`);
    return fallback;
  }

  /** Vérifie que la commande existe et appartient au client connecté (404 / 403 / 503 sinon) */
  async assertOrderBelongsTo(orderId: number, user: AuthenticatedUser): Promise<OrderInfo> {
    const url = `${this.baseUrl()}/api/orders/${orderId}`;

    let res: Response;
    try {
      res = await fetch(url, {
        headers: { Authorization: `Bearer ${user.token}`, Accept: 'application/json' },
        signal: AbortSignal.timeout(5000), // on n'attend pas plus de 5 s
      });
    } catch (e) {
      this.logger.warn(`order-service injoignable (${url}) : ${String(e)}`);
      throw new ServiceUnavailableException('order-service indisponible, réessayez plus tard');
    }

    if (res.status === 404) throw new NotFoundException(`Commande ${orderId} introuvable`);
    if (res.status === 403) throw new ForbiddenException(`La commande ${orderId} n'est pas la vôtre`);
    if (!res.ok) {
      this.logger.warn(`order-service a répondu ${res.status} pour ${url}`);
      throw new ServiceUnavailableException(`order-service a répondu ${res.status}`);
    }

    const order = (await res.json()) as OrderInfo;
    // Double vérification de notre côté
    if (order.clientId !== user.sub) {
      throw new ForbiddenException(`La commande ${orderId} n'est pas la vôtre`);
    }
    return order;
  }
}
