package tn.esprit.foodgo.restaurant.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.esprit.foodgo.restaurant.entity.Dish;

import java.util.List;

public interface DishRepository extends JpaRepository<Dish, Long> {

    List<Dish> findByRestaurantId(Long restaurantId);
}