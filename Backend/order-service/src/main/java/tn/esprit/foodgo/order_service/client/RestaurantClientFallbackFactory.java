package tn.esprit.foodgo.order_service.client;

import lombok.extern.slf4j.Slf4j;
import org.springframework.cloud.openfeign.FallbackFactory;
import org.springframework.stereotype.Component;
import tn.esprit.foodgo.order_service.exception.RestaurantServiceUnavailableException;

/** Fallback du circuit breaker : restaurant-service est arrêté ou trop lent. */
@Slf4j
@Component
public class RestaurantClientFallbackFactory implements FallbackFactory<RestaurantClient> {

    @Override
    public RestaurantClient create(Throwable cause) {
        return new RestaurantClient() {
            @Override
            public java.util.List<DishDto> getDishesByIds(java.util.List<Long> ids) {
                log.warn("restaurant-service indisponible ({}), commande refusée", cause.toString());
                throw new RestaurantServiceUnavailableException();
            }

            @Override
            public RestaurantInfo getRestaurant(Long id) {
                log.warn("restaurant-service indisponible ({}), propriétaire non vérifiable", cause.toString());
                throw new RestaurantServiceUnavailableException();
            }
        };
    }
}
