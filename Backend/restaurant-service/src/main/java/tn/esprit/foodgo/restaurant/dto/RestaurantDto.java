package tn.esprit.foodgo.restaurant.dto;

import tn.esprit.foodgo.restaurant.entity.Restaurant;

import java.util.List;

/** JSON attendu par le front (models.ts : Restaurant). */
public record RestaurantDto(
        Long id,
        String name,
        String category,
        String city,
        String deliveryTime,
        Double deliveryFee,
        Boolean open,
        String art,
        String color,
        List<String> tags,
        String description,
        String phone,
        String hours,
        String address,
        String status,
        Double averageRating,
        Integer reviewCount,
        String ownerUsername   // utilisé par order-service pour vérifier le propriétaire
) {
    public static RestaurantDto from(Restaurant r) {
        return new RestaurantDto(
                r.getId(),
                r.getName(),
                r.getCategory() != null ? r.getCategory().getName() : null,
                r.getCity(),
                r.getDeliveryTime(),
                r.getDeliveryFee(),
                r.getOpen(),
                r.getArt(),
                r.getColor(),
                r.getTags(),
                r.getDescription(),
                r.getPhone(),
                r.getHours(),
                r.getAddress(),
                r.getStatus() != null ? r.getStatus().name() : null,
                r.getAverageRating(),
                r.getReviewCount(),
                r.getOwnerUsername()
        );
    }
}