package com.foodgo.review_service.dto;

import jakarta.validation.constraints.*;

public record ReviewRequest(
        @NotNull Long orderId,
        @NotNull Long restaurantId,
        @Min(1) @Max(5) int rating,
        @Size(max = 1000) String comment) {
}