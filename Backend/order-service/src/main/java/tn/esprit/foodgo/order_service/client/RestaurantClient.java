package tn.esprit.foodgo.order_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;

import java.util.List;

/**
 * Appel synchrone vers restaurant-service (MS1).
 * "restaurant-service" est le nom enregistré dans Eureka : pas d'URL en dur.
 * Si le service ne répond pas, le circuit breaker appelle le fallback.
 */
// primary = false : en profil "mock", c'est MockRestaurantClient (@Primary) qui est utilisé
@FeignClient(name = "restaurant-service", fallbackFactory = RestaurantClientFallbackFactory.class, primary = false)
public interface RestaurantClient {

    @GetMapping("/api/dishes/batch")
    List<DishDto> getDishesByIds(@RequestParam("ids") List<Long> ids);

    /** Le restaurant et son propriétaire : un restaurateur ne gère que les commandes de SON restaurant. */
    @GetMapping("/api/restaurants/{id}")
    RestaurantInfo getRestaurant(@PathVariable("id") Long id);
}
