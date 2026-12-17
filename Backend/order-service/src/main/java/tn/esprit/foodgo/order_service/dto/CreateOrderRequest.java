package tn.esprit.foodgo.order_service.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.List;

/** Le client n'est plus envoyé dans le JSON : il est lu dans le token Keycloak. */
public record CreateOrderRequest(
        @NotNull Long restaurantId,
        @NotBlank String deliveryAddress,
        @NotEmpty List<@Valid OrderItemRequest> items
) {}
