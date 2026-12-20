import { OrderStatus } from '../api/models';

/** Libellé et couleur de badge pour chaque statut de commande (utilisé partout). */
export const ORDER_STATUS: Record<OrderStatus, { label: string; badge: string }> = {
  CREATED: { label: 'À payer', badge: 'grey' },
  PAID: { label: 'Payée', badge: 'amber' },
  ACCEPTED: { label: 'Acceptée', badge: 'peach' },
  PREPARING: { label: 'En cuisine', badge: 'peach' },
  READY: { label: 'Prête', badge: 'green' },
  PICKED_UP: { label: 'En route', badge: 'primary' },
  DELIVERED: { label: 'Livrée', badge: 'green' },
  CANCELLED: { label: 'Annulée', badge: 'grey' },
};

/** Les étapes affichées dans la timeline du suivi. */
export const TIMELINE: { status: OrderStatus; label: string }[] = [
  { status: 'CREATED', label: 'Commande envoyée' },
  { status: 'PAID', label: 'Paiement confirmé' },
  { status: 'ACCEPTED', label: 'Acceptée par le resto' },
  { status: 'PREPARING', label: 'En cuisine' },
  { status: 'READY', label: 'Prête' },
  { status: 'PICKED_UP', label: 'En route' },
  { status: 'DELIVERED', label: 'Livrée' },
];

export function stepIndex(s: OrderStatus): number {
  return TIMELINE.findIndex((t) => t.status === s);
}

export function isActive(s: OrderStatus): boolean {
  return s !== 'DELIVERED' && s !== 'CANCELLED';
}
