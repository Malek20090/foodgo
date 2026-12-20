package tn.esprit.foodgo.restaurant.controller;

import org.springframework.web.bind.annotation.*;
import tn.esprit.foodgo.restaurant.dto.DishBatchDto;
import tn.esprit.foodgo.restaurant.repository.DishRepository;

import java.util.List;

@RestController
@RequestMapping("/api/dishes")
public class DishController {

    private final DishRepository dishRepository;

    public DishController(DishRepository dishRepository) {
        this.dishRepository = dishRepository;
    }

    // Appelé par order-service : GET /api/dishes/batch?ids=10,11
    @GetMapping("/batch")
    public List<DishBatchDto> batch(@RequestParam List<Long> ids) {
        return dishRepository.findAllById(ids).stream()
                .map(d -> new DishBatchDto(
                        d.getId(),
                        d.getRestaurant().getId(),
                        d.getName(),
                        d.getPrice(),
                        d.getAvailable()))
                .toList();
    }
}