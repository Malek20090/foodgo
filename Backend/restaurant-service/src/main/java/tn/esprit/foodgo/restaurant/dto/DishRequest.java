package tn.esprit.foodgo.restaurant.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record DishRequest(
        @NotBlank String name,
        String description,
        @NotNull @Positive Double price,
        Boolean available,
        String category,
        String art
) {
}