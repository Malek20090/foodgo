package tn.esprit.foodgo.payment_service.messaging;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

/**
 * Événement publié sur "foodgo.events".
 * Routing key = type : payment.completed, payment.failed ou payment.refunded.
 * order-service écoute payment.completed pour passer la commande en PAID.
 */
public record PaymentEvent(
        UUID eventId,
        String type,
        Long paymentId,
        Long orderId,
        String clientId,
        BigDecimal amount,
        String method,
        Instant occurredAt
) {}
