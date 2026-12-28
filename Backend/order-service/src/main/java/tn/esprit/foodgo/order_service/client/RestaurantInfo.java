package tn.esprit.foodgo.order_service.client;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

/** Ce qu'on lit dans GET /api/restaurants/{id} (restaurant-service) : le propriétaire. */
@JsonIgnoreProperties(ignoreUnknown = true)
public record RestaurantInfo(Long id, String name, String ownerUsername) {}
