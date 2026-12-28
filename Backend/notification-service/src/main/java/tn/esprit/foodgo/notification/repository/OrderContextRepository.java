package tn.esprit.foodgo.notification.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.esprit.foodgo.notification.entity.OrderContext;

public interface OrderContextRepository extends JpaRepository<OrderContext, Long> {}
