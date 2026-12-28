package tn.esprit.foodgo.restaurant.controller;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import tn.esprit.foodgo.restaurant.config.OwnerCheck;
import tn.esprit.foodgo.restaurant.dto.DishDto;
import tn.esprit.foodgo.restaurant.dto.RestaurantDto;
import tn.esprit.foodgo.restaurant.dto.RestaurantRequest;
import tn.esprit.foodgo.restaurant.entity.Category;
import tn.esprit.foodgo.restaurant.entity.Restaurant;
import tn.esprit.foodgo.restaurant.repository.CategoryRepository;
import tn.esprit.foodgo.restaurant.repository.DishRepository;
import tn.esprit.foodgo.restaurant.repository.RestaurantRepository;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/restaurants")
public class RestaurantController {

    private final RestaurantRepository restaurantRepository;
    private final DishRepository dishRepository;
    private final CategoryRepository categoryRepository;

    public RestaurantController(RestaurantRepository r, DishRepository d, CategoryRepository c) {
        this.restaurantRepository = r;
        this.dishRepository = d;
        this.categoryRepository = c;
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

    // GET /api/restaurants/mine  (RESTAURANT_OWNER) : le(s) restaurant(s) du restaurateur connecté
    // (ADMIN : tous les restaurants actifs, pour pouvoir ouvrir l'espace resto)
    @GetMapping("/mine")
    public List<RestaurantDto> mine() {
        List<Restaurant> list = OwnerCheck.isAdmin()
                ? restaurantRepository.findByStatus(Restaurant.Status.ACTIVE)
                : restaurantRepository.findByOwnerUsername(OwnerCheck.currentUsername());
        return list.stream().map(RestaurantDto::from).toList();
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

    // POST /api/restaurants  (RESTAURANT_OWNER) : nouveau resto, en attente de validation
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public RestaurantDto create(@Valid @RequestBody RestaurantRequest req) {
        Restaurant r = new Restaurant();
        apply(r, req);
        r.setStatus(Restaurant.Status.PENDING);
        r.setOwnerUsername(OwnerCheck.currentUsername()); // le créateur devient propriétaire
        r.setAverageRating(0.0);
        r.setReviewCount(0);
        return RestaurantDto.from(restaurantRepository.save(r));
    }

    // PUT /api/restaurants/{id}  (RESTAURANT_OWNER propriétaire, ou ADMIN) : modifier son resto
    @PutMapping("/{id}")
    public RestaurantDto update(@PathVariable Long id, @Valid @RequestBody RestaurantRequest req) {
        Restaurant r = findOr404(id);
        OwnerCheck.assertOwner(r);
        apply(r, req);
        return RestaurantDto.from(restaurantRepository.save(r));
    }

    // PATCH /api/restaurants/{id}/status  (ADMIN) : body {"status":"ACTIVE"}
    @PatchMapping("/{id}/status")
    public RestaurantDto changeStatus(@PathVariable Long id, @RequestBody Map<String, String> body) {
        Restaurant r = findOr404(id);
        try {
            r.setStatus(Restaurant.Status.valueOf(body.get("status")));
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Status invalide (PENDING, ACTIVE, SUSPENDED)");
        }
        return RestaurantDto.from(restaurantRepository.save(r));
    }

    // ---- outils ----

    private void apply(Restaurant r, RestaurantRequest req) {
        r.setName(req.name());
        r.setCity(req.city());
        r.setAddress(req.address() != null ? req.address() : req.city());
        r.setDeliveryTime(req.deliveryTime());
        r.setDeliveryFee(req.deliveryFee());
        r.setOpen(req.open() != null ? req.open() : true);
        r.setArt(req.art());
        r.setColor(req.color());
        r.setTags(req.tags() != null ? new ArrayList<>(req.tags()) : new ArrayList<>());
        r.setDescription(req.description());
        r.setPhone(req.phone());
        r.setHours(req.hours());
        r.setCategory(findOrCreateCategory(req.category()));
    }

    private Category findOrCreateCategory(String name) {
        if (name == null || name.isBlank()) return null;
        return categoryRepository.findByName(name)
                .orElseGet(() -> categoryRepository.save(new Category(null, name)));
    }

    private Restaurant findOr404(Long id) {
        return restaurantRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Restaurant introuvable : " + id));
    }
}