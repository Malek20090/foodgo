package tn.esprit.foodgo.restaurant.entity;

import jakarta.persistence.*;
import lombok.*;

import java.util.ArrayList;
import java.util.List;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Restaurant {

    public enum Status { PENDING, ACTIVE, SUSPENDED }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;
    private String address;        // adresse de retrait (pour delivery-service)
    private String city;
    private String deliveryTime;   // ex : "25-35 min"
    private Double deliveryFee;
    private Boolean open;

    // champs utilisés par le front
    private String art;            // pizza, burger, lablabi, bowl...
    private String color;          // ex : "#F4A261"
    private String description;
    private String phone;
    private String hours;

    @ElementCollection(fetch = FetchType.EAGER)
    private List<String> tags = new ArrayList<>();   // Pressé, Pas cher, Healthy, Entre amis

    private String ownerId;        // sub du token Keycloak du restaurateur
    private String ownerUsername;  // login Keycloak du restaurateur (preferred_username), ex : resto1

    @Enumerated(EnumType.STRING)
    private Status status;

    private Double averageRating;  // mis à jour par review.created
    private Integer reviewCount;

    @ManyToOne
    private Category category;
}