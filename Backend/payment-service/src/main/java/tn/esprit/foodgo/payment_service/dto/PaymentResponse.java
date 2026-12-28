package tn.esprit.foodgo.payment_service.dto;

import tn.esprit.foodgo.payment_service.entity.Payment;
import tn.esprit.foodgo.payment_service.entity.PaymentMethod;
import tn.esprit.foodgo.payment_service.entity.PaymentStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record PaymentResponse(
        Long id,
        Long orderId,
        String clientId,
        BigDecimal amount,
        PaymentMethod method,
        PaymentStatus status,
        String failureReason,
        LocalDateTime createdAt
) {
    public static PaymentResponse from(Payment p) {
        return new PaymentResponse(p.getId(), p.getOrderId(), p.getClientId(), p.getAmount(),
                p.getMethod(), p.getStatus(), p.getFailureReason(), p.getCreatedAt());
    }
}
