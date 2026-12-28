package com.foodgo.review_service.dto;

public record ReviewSummary(Long restaurantId, double average, long count) {
}