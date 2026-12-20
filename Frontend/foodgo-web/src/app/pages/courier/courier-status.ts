import { DeliveryStatus } from '../../api/models';

/** Libellés des statuts de livraison et action suivante pour le livreur. */
export const DELIVERY_STATUS: Record<DeliveryStatus, { label: string; badge: string; next?: DeliveryStatus; action?: string }> = {
  ASSIGNED: { label: 'À récupérer', badge: 'grey', next: 'PICKED_UP', action: "J'ai récupéré la commande" },
  PICKED_UP: { label: 'En route', badge: 'peach', next: 'DELIVERED', action: 'Livrée' },
  ON_THE_WAY: { label: 'En route', badge: 'peach', next: 'DELIVERED', action: 'Livrée' },
  DELIVERED: { label: 'Livrée', badge: 'green' },
};
