package tn.esprit.foodgo.order_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.esprit.foodgo.order_service.entity.OrderStatusHistory;

import java.util.List;

public interface OrderStatusHistoryRepository extends JpaRepository<OrderStatusHistory, Long> {

    List<OrderStatusHistory> findByOrderIdOrderByChangedAtAscIdAsc(Long orderId);
}
