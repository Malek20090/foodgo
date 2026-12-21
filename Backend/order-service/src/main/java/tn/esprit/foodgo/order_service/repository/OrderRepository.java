package tn.esprit.foodgo.order_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.esprit.foodgo.order_service.entity.Order;
import tn.esprit.foodgo.order_service.entity.OrderStatus;

import java.util.List;

public interface OrderRepository extends JpaRepository<Order, Long> {

    List<Order> findByClientId(String clientId);

    List<Order> findByRestaurantId(Long restaurantId);

    List<Order> findByStatus(OrderStatus status);

    /** Commandes encore à payer créées avant une date (annulation automatique). */
    List<Order> findByStatusAndCreatedAtBefore(OrderStatus status, java.time.LocalDateTime before);
}
