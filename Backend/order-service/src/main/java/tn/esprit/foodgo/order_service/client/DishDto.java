package tn.esprit.foodgo.order_service.client;

import java.math.BigDecimal;

/** Plat tel que renvoyé par restaurant-service (GET /api/dishes/batch?ids=). */
public record DishDto(
        Long id,
        Long restaurantId,
        String name,
        BigDecimal price,
        boolean available
) {}
