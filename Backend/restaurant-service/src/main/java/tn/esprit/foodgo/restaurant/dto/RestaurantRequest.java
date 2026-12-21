package tn.esprit.foodgo.restaurant.dto;

import jakarta.validation.constraints.NotBlank;

import java.util.List;

public record RestaurantRequest(
        @NotBlank String name,
        String category,
        @NotBlank String city,
        String address,
        String deliveryTime,
        Double deliveryFee,
        Boolean open,
        String art,
        String color,
        List<String> tags,
        String description,
        String phone,
        String hours
) {
}