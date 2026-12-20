package tn.esprit.foodgo.restaurant.controller;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import tn.esprit.foodgo.restaurant.dto.DishDto;
import tn.esprit.foodgo.restaurant.dto.RestaurantDto;
import tn.esprit.foodgo.restaurant.entity.Restaurant;
import tn.esprit.foodgo.restaurant.repository.DishRepository;
import tn.esprit.foodgo.restaurant.repository.RestaurantRepository;

import java.util.List;

@RestController
@RequestMapping("/api/restaurants")
public class RestaurantController {

    private final RestaurantRepository restaurantRepository;
    private final DishRepository dishRepository;

    public RestaurantController(RestaurantRepository r, DishRepository d) {
        this.restaurantRepository = r;
        this.dishRepository = d;
    }

    // GET /api/restaurants?city=Ariana&category=Pizza  (public, restaurants actifs)
    @GetMapping
    public List<RestaurantDto> list(@RequestParam(required = false) String city,
                                    @RequestParam(required = false) String category) {
        return restaurantRepository.findByStatus(Restaurant.Status.ACTIVE).stream()
                .filter(r -> city == null || city.equalsIgnoreCase(r.getCity()))
                .filter(r -> category == null || (r.getCategory() != null
                        && r.getCategory().getName().toLowerCase().contains(category.toLowerCase())))
                .map(RestaurantDto::from)
                .toList();
    }

    // GET /api/restaurants/{id}  (public)
    @GetMapping("/{id}")
    public RestaurantDto get(@PathVariable Long id) {
        return RestaurantDto.from(findOr404(id));
    }

    // GET /api/restaurants/{id}/dishes  (public : le menu)
    @GetMapping("/{id}/dishes")
    public List<DishDto> dishes(@PathVariable Long id) {
        findOr404(id);
        return dishRepository.findByRestaurantId(id).stream()
                .map(DishDto::from)
                .toList();
    }

    private Restaurant findOr404(Long id) {
        return restaurantRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Restaurant introuvable : " + id));
    }
}