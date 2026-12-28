package tn.esprit.foodgo.payment_service.client;

import java.math.BigDecimal;

/** Réponse de GET /api/orders/{id}/summary (order-service). */
public record OrderSummary(
        Long id,
        String clientId,
        Long restaurantId,
        String status,
        BigDecimal totalAmount
) {}
