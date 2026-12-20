package tn.esprit.foodgo.payment_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.esprit.foodgo.payment_service.entity.Payment;
import tn.esprit.foodgo.payment_service.entity.PaymentStatus;

import java.util.List;

public interface PaymentRepository extends JpaRepository<Payment, Long> {

    List<Payment> findByClientIdOrderByIdDesc(String clientId);

    List<Payment> findByOrderIdOrderByIdDesc(Long orderId);

    boolean existsByOrderIdAndStatus(Long orderId, PaymentStatus status);
}
