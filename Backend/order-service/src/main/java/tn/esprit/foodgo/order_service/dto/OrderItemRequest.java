package tn.esprit.foodgo.order_service.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/** Le client envoie seulement le plat et la quantité : le nom et le prix viennent de restaurant-service. */
public record OrderItemRequest(
        @NotNull Long dishId,
        @NotNull @Min(1) Integer quantity
) {}
