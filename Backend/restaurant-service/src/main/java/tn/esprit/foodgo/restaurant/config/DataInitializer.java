package tn.esprit.foodgo.restaurant.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import tn.esprit.foodgo.restaurant.entity.Category;
import tn.esprit.foodgo.restaurant.entity.Dish;
import tn.esprit.foodgo.restaurant.entity.Restaurant;
import tn.esprit.foodgo.restaurant.repository.CategoryRepository;
import tn.esprit.foodgo.restaurant.repository.DishRepository;
import tn.esprit.foodgo.restaurant.repository.RestaurantRepository;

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

        Category pizza   = categoryRepo.save(new Category(null, "Pizza"));
        Category burger  = categoryRepo.save(new Category(null, "Burger"));
        Category tunisien= categoryRepo.save(new Category(null, "Tunisien"));
        Category healthy = categoryRepo.save(new Category(null, "Healthy"));

        Restaurant r1 = restaurantRepo.save(resto("Pizza Napoli", "Rue de Marseille", "Tunis", "25-35 min", 3.0, pizza));
        Restaurant r2 = restaurantRepo.save(resto("Burger Lab", "Avenue Habib Bourguiba", "Tunis", "20-30 min", 2.5, burger));
        Restaurant r3 = restaurantRepo.save(resto("Dar Lablabi", "Rue Ibn Khaldoun", "Ariana", "15-25 min", 2.0, tunisien));
        Restaurant r4 = restaurantRepo.save(resto("Green Bowl", "Les Berges du Lac", "Tunis", "20-30 min", 3.5, healthy));

        dishRepo.save(new Dish(10L, "Pizza Margherita", "Tomate, mozzarella, basilic", 15.5, true, "Pizzas", r1));
        dishRepo.save(new Dish(11L, "Pizza 4 Fromages", "Mozzarella, gorgonzola, emmental, parmesan", 19.0, true, "Pizzas", r1));
        dishRepo.save(new Dish(12L, "Pizza Neptune", "Thon, olives, oignons", 17.0, true, "Pizzas", r1));
        dishRepo.save(new Dish(13L, "Tiramisu", "Dessert maison", 8.0, true, "Desserts", r1));
        dishRepo.save(new Dish(14L, "Coca-Cola", "33 cl", 3.0, true, "Boissons", r1));

        dishRepo.save(new Dish(20L, "Classic Burger", "Boeuf, cheddar, salade, tomate", 16.0, true, "Burgers", r2));
        dishRepo.save(new Dish(21L, "Frites maison", "Portion moyenne", 5.0, true, "Accompagnements", r2));

        dishRepo.save(new Dish(30L, "Lablabi", "Pois chiches, pain, oeuf, harissa", 6.5, true, "Plats", r3));
        dishRepo.save(new Dish(31L, "Brik à l'oeuf", "Feuille de brik, oeuf, thon", 4.0, true, "Entrées", r3));

        dishRepo.save(new Dish(40L, "Poke Bowl Saumon", "Riz, saumon, avocat, edamame", 22.0, true, "Bowls", r4));
        dishRepo.save(new Dish(41L, "Salade César", "Poulet, parmesan, croûtons", 14.0, true, "Salades", r4));
    }

    private Restaurant resto(String name, String address, String city, String time, Double fee, Category cat) {
        Restaurant r = new Restaurant();
        r.setName(name);
        r.setAddress(address);
        r.setCity(city);
        r.setDeliveryTime(time);
        r.setDeliveryFee(fee);
        r.setOpen(true);
        r.setStatus(Restaurant.Status.ACTIVE);
        r.setAverageRating(0.0);
        r.setReviewCount(0);
        r.setCategory(cat);
        return r;
    }
}