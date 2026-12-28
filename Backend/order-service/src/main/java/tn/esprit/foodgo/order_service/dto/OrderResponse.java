package tn.esprit.foodgo.order_service.dto;

import tn.esprit.foodgo.order_service.entity.OrderStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record OrderResponse(
        Long id,
        String clientId,
        Long restaurantId,
        OrderStatus status,
        String deliveryAddress,
        BigDecimal totalAmount,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        List<OrderItemResponse> items
) {}
