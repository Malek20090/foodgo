package com.foodgo.review_service.repository;

import com.foodgo.review_service.model.Review;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ReviewRepository extends JpaRepository<Review, Long> {

    boolean existsByOrderId(Long orderId);

    List<Review> findByRestaurantIdAndVisibleTrueOrderByCreatedAtDesc(Long restaurantId);

    List<Review> findByClientIdOrderByCreatedAtDesc(String clientId);

    @Query("select coalesce(avg(r.rating), 0) from Review r where r.restaurantId = :id and r.visible = true")
    double averageRating(@Param("id") Long restaurantId);

    long countByRestaurantIdAndVisibleTrue(Long restaurantId);
}