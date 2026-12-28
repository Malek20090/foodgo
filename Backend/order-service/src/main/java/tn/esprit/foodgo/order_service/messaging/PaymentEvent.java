package tn.esprit.foodgo.order_service.messaging;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

/**
 * Événement publié par payment-service sur l'exchange "foodgo.events"
 * avec la routing key "payment.completed" (ou "payment.failed").
 * Contrat à respecter par payment-service : au minimum orderId et type.
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record PaymentEvent(
        UUID eventId,
        String type,          // payment.completed, payment.failed
        Long paymentId,
        Long orderId,
        BigDecimal amount,
        Instant occurredAt
) {}
