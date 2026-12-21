package tn.esprit.foodgo.order_service.entity;

/**
 * Cycle de vie d'une commande FoodGo.
 * CREATED -> PAID -> ACCEPTED -> PREPARING -> READY -> PICKED_UP -> DELIVERED
 * (ou CANCELLED avant la livraison)
 */
public enum OrderStatus {
    CREATED,
    PAID,
    ACCEPTED,
    PREPARING,
    READY,
    PICKED_UP,
    DELIVERED,
    CANCELLED
}
