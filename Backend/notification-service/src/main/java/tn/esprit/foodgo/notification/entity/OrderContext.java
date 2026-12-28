package tn.esprit.foodgo.notification.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Mémoire d'une commande : qui est le client, quel restaurant, quel livreur.
 * Utile car delivery.status.changed ne contient que orderId.
 */
@Entity
@Table(name = "order_contexts")
@Getter
@Setter
@NoArgsConstructor
public class OrderContext {

    @Id
    private Long orderId;

    private String clientId;

    private Long restaurantId;

    private String courierUserId;   // connu quand un livreur est affecté

    @Column(nullable = false)
    private boolean paid = false;   // le restaurateur ne voit la commande qu'une fois payée

    public OrderContext(Long orderId) {
        this.orderId = orderId;
    }
}
