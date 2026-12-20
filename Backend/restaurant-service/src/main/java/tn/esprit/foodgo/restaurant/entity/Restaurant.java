package tn.esprit.foodgo.restaurant.entity;

import jakarta.persistence.*;
import lombok.*;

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

    private String ownerId;        // sub du token Keycloak du restaurateur

    @Enumerated(EnumType.STRING)
    private Status status;

    private Double averageRating;  // mis à jour par review.created
    private Integer reviewCount;

    @ManyToOne
    private Category category;
}