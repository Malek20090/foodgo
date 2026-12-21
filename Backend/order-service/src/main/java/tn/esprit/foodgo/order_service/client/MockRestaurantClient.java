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

    /** Mêmes plats (ids, prix) que les données de test du front et de restaurant-service. */
    private static final Map<Long, DishDto> DISHES = Map.ofEntries(
            dish(10, 1, "Pizza Margherita", "15.50", true),
            dish(11, 1, "Coca-Cola 33 cl", "3.00", true),
            dish(12, 1, "Pizza Végétarienne", "16.00", false),
            dish(13, 1, "Pizza Neptune", "17.50", true),
            dish(14, 1, "Pizza 4 fromages", "19.00", true),
            dish(20, 2, "Smash Burger", "18.00", true),
            dish(21, 2, "Frites maison", "5.00", true),
            dish(30, 3, "Lablabi complet", "6.50", true),
            dish(31, 3, "Kafteji", "7.00", true),
            dish(40, 4, "Bowl poulet grillé", "16.00", true),
            dish(41, 4, "Jus detox", "6.00", true)
    );

    private static Map.Entry<Long, DishDto> dish(long id, long restaurantId, String name, String price, boolean available) {
        return Map.entry(id, new DishDto(id, restaurantId, name, new BigDecimal(price), available));
    }

    @Override
    public List<DishDto> getDishesByIds(List<Long> ids) {
        return ids.stream().filter(DISHES::containsKey).map(DISHES::get).toList();
    }

    /** Mêmes propriétaires que restaurant-service : resto1 -> 1 (Pizza Napoli), resto2 -> 2 (Burger Lab). */
    @Override
    public RestaurantInfo getRestaurant(Long id) {
        String owner = id == 1L ? "resto1" : id == 2L ? "resto2" : null;
        return new RestaurantInfo(id, "Restaurant " + id, owner);
    }
}
