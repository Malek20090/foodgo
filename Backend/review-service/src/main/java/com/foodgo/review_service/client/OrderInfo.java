package com.foodgo.review_service.client;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

/** Ce qu'on lit dans la réponse de GET /api/orders/{id} (order-service). */
@JsonIgnoreProperties(ignoreUnknown = true)
public record OrderInfo(Long id, String clientId, Long restaurantId, String status) {}
