package tn.esprit.foodgo.order_service.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

/**
 * Une ligne par changement de statut d'une commande : quel statut, qui l'a fait, à quelle heure.
 * Sert d'audit et alimente la timeline du suivi côté client.
 */
@Entity
@Table(name = "order_status_history", indexes = @Index(columnList = "orderId"))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OrderStatusHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long orderId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private OrderStatus status;

    /** Nom de l'utilisateur Keycloak, ou un acteur technique (payment-service, annulation automatique). */
    @Column(nullable = false)
    private String changedBy;

    @Column(nullable = false)
    private LocalDateTime changedAt;
}
