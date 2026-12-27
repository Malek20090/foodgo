package tn.esprit.foodgo.notification.client;

/** Ce qu'on lit de restaurant-service : le nom et le login Keycloak du propriétaire. */
public record RestaurantInfo(Long id, String name, String ownerUsername) {}
