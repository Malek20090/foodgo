package tn.esprit.foodgo.payment_service.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import tn.esprit.foodgo.payment_service.entity.PaymentMethod;

/** Le client envoie seulement la commande et le moyen de paiement : le montant vient d'order-service. */
public record CreatePaymentRequest(
        @NotNull @Positive Long orderId,
        @NotNull PaymentMethod method
) {}
