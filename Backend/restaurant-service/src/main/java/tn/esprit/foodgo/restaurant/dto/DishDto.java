package tn.esprit.foodgo.restaurant.dto;

import tn.esprit.foodgo.restaurant.entity.Dish;

/** JSON attendu par le front (models.ts : Dish). */
public record DishDto(
        Long id,
        Long restaurantId,
        String name,
        String description,
        Double price,
        Boolean available,
        String category,
        String art
) {
    public static DishDto from(Dish d) {
        return new DishDto(
                d.getId(),
                d.getRestaurant().getId(),
                d.getName(),
                d.getDescription(),
                d.getPrice(),
                d.getAvailable(),
                d.getCategory(),
                d.getArt()
        );
    }
}