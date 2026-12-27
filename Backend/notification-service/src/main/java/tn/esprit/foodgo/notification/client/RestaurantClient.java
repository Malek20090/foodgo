package tn.esprit.foodgo.notification.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

/**
 * Appel vers restaurant-service (trouvé dans Eureka). Les événements ne contiennent que
 * restaurantId : on demande qui est le propriétaire pour pouvoir le prévenir.
 */
@FeignClient(name = "restaurant-service")
public interface RestaurantClient {

    @GetMapping("/api/restaurants/{id}")
    RestaurantInfo getRestaurant(@PathVariable("id") Long id);
}
