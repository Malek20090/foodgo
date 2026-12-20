package tn.esprit.foodgo.order_service.dto;

import tn.esprit.foodgo.order_service.entity.OrderStatus;

import java.math.BigDecimal;

/**
 * Résumé d'une commande, utilisé par payment-service (OpenFeign) avant de créer un paiement :
 * il vérifie le montant à payer et que la commande est bien au statut CREATED.
 */
public record OrderSummaryResponse(
        Long id,
        String clientId,
        Long restaurantId,
        OrderStatus status,
        BigDecimal totalAmount
) {}
