package tn.esprit.foodgo.restaurant.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Dish {

    @Id
    private Long id;              // ids fixes (10, 11, 20...) comme le front

    private String name;
    private String description;
    private Double price;
    private Boolean available;
    private String category;      // ex : "Pizzas", "Boissons"
    private String art;           // dessin du front : pizza, burger, lablabi, bowl, drink, fries, dessert

    @ManyToOne
    private Restaurant restaurant;
}