package tn.esprit.foodgo.restaurant.controller;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import tn.esprit.foodgo.restaurant.config.OwnerCheck;
import tn.esprit.foodgo.restaurant.dto.DishBatchDto;
import tn.esprit.foodgo.restaurant.dto.DishDto;
import tn.esprit.foodgo.restaurant.dto.DishRequest;
import tn.esprit.foodgo.restaurant.entity.Dish;
import tn.esprit.foodgo.restaurant.entity.Restaurant;
import tn.esprit.foodgo.restaurant.repository.DishRepository;
import tn.esprit.foodgo.restaurant.repository.RestaurantRepository;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class DishController {

    private final DishRepository dishRepository;
    private final RestaurantRepository restaurantRepository;

    public DishController(DishRepository d, RestaurantRepository r) {
        this.dishRepository = d;
        this.restaurantRepository = r;
    }

    // GET /api/dishes/batch?ids=10,11  (appelé par order-service, NE PAS CHANGER)
    @GetMapping("/dishes/batch")
    public List<DishBatchDto> batch(@RequestParam List<Long> ids) {
        return dishRepository.findAllById(ids).stream()
                .map(d -> new DishBatchDto(d.getId(), d.getRestaurant().getId(),
                        d.getName(), d.getPrice(), d.getAvailable()))
                .toList();
    }

    // POST /api/restaurants/{id}/dishes  (RESTAURANT_OWNER) : ajouter un plat
    @PostMapping("/restaurants/{restaurantId}/dishes")
    @ResponseStatus(HttpStatus.CREATED)
    public DishDto create(@PathVariable Long restaurantId, @Valid @RequestBody DishRequest req) {
        Restaurant r = restaurantRepository.findById(restaurantId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Restaurant introuvable : " + restaurantId));
        OwnerCheck.assertOwner(r);
        Dish d = new Dish();
        d.setId(nextId());
        d.setRestaurant(r);
        apply(d, req);
        return DishDto.from(dishRepository.save(d));
    }

    // PUT /api/dishes/{id}  (RESTAURANT_OWNER) : modifier un plat
    @PutMapping("/dishes/{id}")
    public DishDto update(@PathVariable Long id, @Valid @RequestBody DishRequest req) {
        Dish d = findOr404(id);
        OwnerCheck.assertOwner(d.getRestaurant());
        apply(d, req);
        return DishDto.from(dishRepository.save(d));
    }

    // PATCH /api/dishes/{id}/availability  (RESTAURANT_OWNER) : body {"available": false}
    @PatchMapping("/dishes/{id}/availability")
    public DishDto availability(@PathVariable Long id, @RequestBody Map<String, Boolean> body) {
        Boolean available = body.get("available");
        if (available == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Champ 'available' obligatoire");
        }
        Dish d = findOr404(id);
        OwnerCheck.assertOwner(d.getRestaurant());
        d.setAvailable(available);
        return DishDto.from(dishRepository.save(d));
    }

    // ---- outils ----

    private void apply(Dish d, DishRequest req) {
        d.setName(req.name());
        d.setDescription(req.description());
        d.setPrice(req.price());
        d.setAvailable(req.available() != null ? req.available() : true);
        d.setCategory(req.category());
        d.setArt(req.art());
    }

    // Les ids des plats sont fixes (10, 11, ...) : le nouveau prend le plus grand + 1
    private Long nextId() {
        return dishRepository.findAll().stream()
                .mapToLong(Dish::getId)
                .max()
                .orElse(0L) + 1;
    }

    private Dish findOr404(Long id) {
        return dishRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Plat introuvable : " + id));
    }
}