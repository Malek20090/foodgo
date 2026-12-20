package tn.esprit.foodgo.restaurant.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.esprit.foodgo.restaurant.entity.Category;

public interface CategoryRepository extends JpaRepository<Category, Long> {
}