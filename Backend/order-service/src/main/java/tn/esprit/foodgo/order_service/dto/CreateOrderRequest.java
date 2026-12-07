package tn.esprit.foodgo.order_service.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public record CreateOrderRequest(
        @NotBlank String clientId,      // plus tard : lu dans le token Keycloak
        @NotNull Long restaurantId,
        @NotBlank String deliveryAddress,
        @NotEmpty List<@Valid OrderItemRequest> items
) {}
