package tn.esprit.foodgo.order_service.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;
import tn.esprit.foodgo.order_service.client.RestaurantClient;
import tn.esprit.foodgo.order_service.client.RestaurantInfo;

/**
 * Un restaurateur ne voit et ne fait avancer que les commandes de SON restaurant.
 * Le propriétaire est connu de restaurant-service (ownerUsername) : appel OpenFeign via Eureka.
 * ADMIN et livreur ne sont pas concernés.
 */
@Component
@RequiredArgsConstructor
public class RestaurantOwnership {

    private final RestaurantClient restaurantClient;

    public void check(Long restaurantId, Authentication auth) {
        boolean owner = auth.getAuthorities().stream().anyMatch(a -> "ROLE_RESTAURANT_OWNER".equals(a.getAuthority()));
        boolean admin = auth.getAuthorities().stream().anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
        if (!owner || admin) {
            return;
        }
        RestaurantInfo info = restaurantClient.getRestaurant(restaurantId);
        // auth.getName() = preferred_username (login Keycloak), comme ownerUsername
        if (info == null || !auth.getName().equals(info.ownerUsername())) {
            throw new AccessDeniedException("Le restaurant " + restaurantId + " n'est pas le vôtre");
        }
    }
}
