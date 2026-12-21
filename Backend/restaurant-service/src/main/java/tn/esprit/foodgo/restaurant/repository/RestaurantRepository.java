package tn.esprit.foodgo.restaurant.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.esprit.foodgo.restaurant.entity.Restaurant;

import java.util.List;

public interface RestaurantRepository extends JpaRepository<Restaurant, Long> {

    List<Restaurant> findByStatus(Restaurant.Status status);

    List<Restaurant> findByOwnerUsername(String ownerUsername);
}