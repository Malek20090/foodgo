package tn.esprit.foodgo.order_service.client;

import org.springframework.context.annotation.Primary;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

/**
 * Faux restaurant-service, actif seulement avec le profil "mock".
 * Permet de tester order-service tant que restaurant-service n'est pas prêt.
 */
@Primary
@Component
@Profile("mock")
public class MockRestaurantClient implements RestaurantClient {

    private static final Map<Long, DishDto> DISHES = Map.of(
            10L, new DishDto(10L, 1L, "Pizza Margherita", new BigDecimal("15.50"), true),
            11L, new DishDto(11L, 1L, "Coca", new BigDecimal("3.00"), true),
            12L, new DishDto(12L, 1L, "Lablabi", new BigDecimal("6.00"), false),
            20L, new DishDto(20L, 2L, "Burger", new BigDecimal("18.00"), true)
    );

    @Override
    public List<DishDto> getDishesByIds(List<Long> ids) {
        return ids.stream().filter(DISHES::containsKey).map(DISHES::get).toList();
    }
}
