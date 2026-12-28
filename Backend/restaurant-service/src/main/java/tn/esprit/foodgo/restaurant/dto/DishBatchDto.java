package tn.esprit.foodgo.restaurant.dto;

public record DishBatchDto(
        Long id,
        Long restaurantId,
        String name,
        Double price,
        Boolean available
) {}