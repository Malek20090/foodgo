import { DeliveryStatus } from '../../api/models';

/** Libellés des statuts de livraison et action suivante (même cycle que delivery-service). */
export const DELIVERY_STATUS: Record<DeliveryStatus, { label: string; badge: string; next?: DeliveryStatus; action?: string }> = {
  PENDING: { label: 'En attente de livreur', badge: 'grey' },
  ASSIGNED: { label: 'À récupérer', badge: 'grey', next: 'PICKED_UP', action: "J'ai récupéré la commande" },
  PICKED_UP: { label: 'Récupérée', badge: 'peach', next: 'ON_THE_WAY', action: 'Je pars livrer' },
  ON_THE_WAY: { label: 'En route', badge: 'peach', next: 'DELIVERED', action: 'Livrée' },
  DELIVERED: { label: 'Livrée', badge: 'green' },
};
