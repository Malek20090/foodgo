/* Modèles partagés par les pages. Les champs suivent les contrats d'API de Documentation/Conception.md. */

/** Dessin utilisé à la place d'une photo. */
export type FoodArt = 'pizza' | 'burger' | 'lablabi' | 'bowl' | 'drink' | 'fries' | 'dessert';

export interface Restaurant {
  id: number;
  name: string;
  category: string;
  city: string;
  deliveryTime: string;
  deliveryFee: number;
  open: boolean;
  art: FoodArt;
  color: string;
  /** Moods de l'accueil : Pressé, Pas cher, Healthy, Entre amis. */
  tags: string[];
  description?: string;
  phone?: string;
  hours?: string;
}

export interface Dish {
  id: number;
  restaurantId: number;
  name: string;
  description: string;
  price: number;
  available: boolean;
  category: string;
  art: FoodArt;
}

/* ----- order-service (réel) ----- */
export type OrderStatus = 'CREATED' | 'PAID' | 'ACCEPTED' | 'PREPARING' | 'READY' | 'PICKED_UP' | 'DELIVERED' | 'CANCELLED';

/** Une étape de l'historique d'une commande (GET /api/orders/{id}/history). */
export interface StatusHistory { status: OrderStatus; changedBy: string; changedAt: string; }

export interface OrderItem { dishId: number; dishName: string; unitPrice: number; quantity: number; subTotal: number; }

export interface Order {
  id: number;
  clientId: string;
  restaurantId: number;
  status: OrderStatus;
  deliveryAddress: string;
  totalAmount: number;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
}

export interface CreateOrderRequest {
  restaurantId: number;
  deliveryAddress: string;
  items: { dishId: number; quantity: number }[];
}

/* ----- delivery-service ----- */
export type DeliveryStatus = 'PENDING' | 'ASSIGNED' | 'PICKED_UP' | 'ON_THE_WAY' | 'DELIVERED';
export interface Delivery { id: number; orderId: number; restaurantName: string; address: string; fee: number; status: DeliveryStatus; courierName: string; }

/* ----- payment-service ----- */
export type PaymentMethod = 'CARD' | 'CASH';
export interface Payment { id: number; orderId: number; amount: number; method: PaymentMethod; status: 'COMPLETED' | 'FAILED' | 'REFUNDED'; failureReason?: string; }

/* ----- review-service ----- */
export interface Review { id?: number; orderId: number; restaurantId: number; rating: number; comment: string; }

/* ----- reclamation-service ----- */
export type ReclamationStatus = 'OUVERTE' | 'EN_COURS' | 'RESOLUE' | 'REJETEE';
/** id absent tant que le serveur n'a pas enregistré le message. */
export interface ChatMessage { id?: number; from: 'CLIENT' | 'SUPPORT'; text: string; at: string; edited?: boolean; }
export interface Reclamation { id: number; orderId: number; type: string; status: ReclamationStatus; createdAt: string; messages: ChatMessage[]; }

/* ----- recrutement-service ----- */
export type CandidatureType = 'LIVREUR' | 'RESTAURANT';
export interface Candidature { id?: number; type: CandidatureType; fullName: string; phone: string; city: string; details: string; status?: 'EN_ATTENTE' | 'ACCEPTEE' | 'REFUSEE'; }

/* ----- notification-service ----- */
export type NotificationType = 'COMMANDE' | 'PAIEMENT' | 'LIVRAISON' | 'RECLAMATION' | 'ANNONCE';
/** targetId : n° de commande ou de réclamation à ouvrir au clic. */
export interface AppNotification { id: number; type?: NotificationType; title: string; body: string; targetId?: number | null; read: boolean; createdAt: string; }
