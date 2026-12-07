package tn.esprit.foodgo.order_service.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.math.BigDecimal;

public record OrderItemRequest(
        @NotNull Long dishId,
        @NotBlank String dishName,      // plus tard : récupéré via OpenFeign (restaurant-service)
        @NotNull @Positive BigDecimal unitPrice, // plus tard : récupéré via OpenFeign
        @NotNull @Min(1) Integer quantity
) {}
