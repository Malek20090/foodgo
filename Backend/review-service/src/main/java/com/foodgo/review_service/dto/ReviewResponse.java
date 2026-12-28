package com.foodgo.review_service.dto;

import com.foodgo.review_service.model.Review;
import java.time.Instant;

public record ReviewResponse(
        Long id, Long orderId, Long restaurantId, int rating,
        String comment, boolean visible, Instant createdAt) {

    public static ReviewResponse from(Review r) {
        return new ReviewResponse(r.getId(), r.getOrderId(), r.getRestaurantId(),
                r.getRating(), r.getComment(), r.isVisible(), r.getCreatedAt());
    }
}