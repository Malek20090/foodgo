package tn.esprit.foodgo.order_service.messaging;

import tn.esprit.foodgo.order_service.entity.OrderStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

/**
 * Événement publié sur RabbitMQ (exchange "foodgo.events").
 * eventId permet aux consommateurs d'être idempotents (ignorer un message reçu deux fois).
 */
public record OrderEvent(
        UUID eventId,
        String type,          // order.created, order.status.changed, order.cancelled
        Long orderId,
        String clientId,
        Long restaurantId,
        OrderStatus status,
        BigDecimal totalAmount,
        String deliveryAddress,
        Instant occurredAt
) {}
