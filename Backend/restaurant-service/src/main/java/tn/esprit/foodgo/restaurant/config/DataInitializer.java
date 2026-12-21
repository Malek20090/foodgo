package tn.esprit.foodgo.restaurant.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import tn.esprit.foodgo.restaurant.entity.Category;
import tn.esprit.foodgo.restaurant.entity.Dish;
import tn.esprit.foodgo.restaurant.entity.Restaurant;
import tn.esprit.foodgo.restaurant.repository.CategoryRepository;
import tn.esprit.foodgo.restaurant.repository.DishRepository;
import tn.esprit.foodgo.restaurant.repository.RestaurantRepository;

import java.util.List;

/** Mêmes ids, noms et prix que le front (restaurant.api.ts) et le profil mock d'order-service. */
@Component
public class DataInitializer implements CommandLineRunner {

    private final CategoryRepository categoryRepo;
    private final RestaurantRepository restaurantRepo;
    private final DishRepository dishRepo;

    public DataInitializer(CategoryRepository c, RestaurantRepository r, DishRepository d) {
        this.categoryRepo = c;
        this.restaurantRepo = r;
        this.dishRepo = d;
    }

    @Override
    public void run(String... args) {
        if (restaurantRepo.count() > 0) return;

        Category pizza    = categoryRepo.save(new Category(null, "Pizza · Italien"));
        Category burger   = categoryRepo.save(new Category(null, "Burger · Américain"));
        Category tunisien = categoryRepo.save(new Category(null, "Tunisien"));
        Category healthy  = categoryRepo.save(new Category(null, "Healthy · Salades"));

        // l'ordre d'insertion donne les ids 1, 2, 3, 4
        Restaurant r1 = restaurantRepo.save(resto("Pizza Napoli", "Ariana", "25-35 min", 2.5, "pizza", "#F4A261",
                List.of("Pas cher", "Entre amis"), pizza));
        Restaurant r2 = restaurantRepo.save(resto("Burger Lab", "Ennasr", "20-30 min", 3.0, "burger", "#E4572E",
                List.of("Entre amis", "Pressé"), burger));
        Restaurant r3 = restaurantRepo.save(resto("Dar Lablabi", "Ariana", "15-25 min", 1.5, "lablabi", "#FCE3D6",
                List.of("Pressé", "Pas cher"), tunisien));
        Restaurant r4 = restaurantRepo.save(resto("Green Bowl", "Menzah", "30-40 min", 2.0, "bowl", "#2B2D42",
                List.of("Healthy"), healthy));

        // Propriétaires (login Keycloak) : resto1 gère Pizza Napoli, resto2 gère Burger Lab
        r1.setOwnerUsername("resto1");
        r2.setOwnerUsername("resto2");
        restaurantRepo.saveAll(List.of(r1, r2));

        dishRepo.save(new Dish(10L, "Pizza Margherita", "Tomate, mozzarella, basilic frais", 15.5, true, "Pizzas", "pizza", r1));
        dishRepo.save(new Dish(11L, "Coca-Cola 33 cl", "Bien frais", 3.0, true, "Boissons", "drink", r1));
        dishRepo.save(new Dish(12L, "Pizza Végétarienne", "Indisponible pour le moment", 16.0, false, "Pizzas", "pizza", r1));
        dishRepo.save(new Dish(13L, "Pizza Neptune", "Thon, olives, harissa douce", 17.5, true, "Pizzas", "pizza", r1));
        dishRepo.save(new Dish(14L, "Pizza 4 fromages", "Mozzarella, gouda, emmental, bleu", 19.0, true, "Pizzas", "pizza", r1));

        dishRepo.save(new Dish(20L, "Smash Burger", "Double steak, cheddar, oignons", 18.0, true, "Burgers", "burger", r2));
        dishRepo.save(new Dish(21L, "Frites maison", "Croustillantes, sel de mer", 5.0, true, "Accompagnements", "fries", r2));

        dishRepo.save(new Dish(30L, "Lablabi complet", "Pois chiches, oeuf, thon, harissa", 6.5, true, "Plats", "lablabi", r3));
        dishRepo.save(new Dish(31L, "Kafteji", "Légumes frits, oeuf, piment", 7.0, true, "Plats", "lablabi", r3));

        dishRepo.save(new Dish(40L, "Bowl poulet grillé", "Quinoa, avocat, légumes croquants", 16.0, true, "Bowls", "bowl", r4));
        dishRepo.save(new Dish(41L, "Jus detox", "Pomme, concombre, menthe", 6.0, true, "Boissons", "drink", r4));
    }

    private Restaurant resto(String name, String city, String time, Double fee,
                             String art, String color, List<String> tags, Category cat) {
        Restaurant r = new Restaurant();
        r.setName(name);
        r.setAddress(city);
        r.setCity(city);
        r.setDeliveryTime(time);
        r.setDeliveryFee(fee);
        r.setOpen(true);
        r.setArt(art);
        r.setColor(color);
        r.setTags(new java.util.ArrayList<>(tags));
        r.setStatus(Restaurant.Status.ACTIVE);
        r.setAverageRating(0.0);
        r.setReviewCount(0);
        r.setCategory(cat);
        return r;
    }
}