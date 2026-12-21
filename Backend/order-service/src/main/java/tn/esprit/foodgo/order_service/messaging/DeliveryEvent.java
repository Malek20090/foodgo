package tn.esprit.foodgo.order_service.messaging;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

/**
 * Événement publié par delivery-service (Python / FastAPI) sur l'exchange "foodgo.events"
 * avec la routing key "delivery.status.changed".
 * status : PENDING, ASSIGNED, PICKED_UP, ON_THE_WAY, DELIVERED
 * Les champs sont en String : le message vient d'un autre langage, on reste tolérant.
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record DeliveryEvent(
        String eventId,
        String type,
        Long deliveryId,
        Long orderId,
        String status,
        Long courierId,
        String occurredAt
) {}
