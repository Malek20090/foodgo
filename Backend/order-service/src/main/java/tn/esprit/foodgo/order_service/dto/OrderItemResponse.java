package tn.esprit.foodgo.order_service.dto;

import java.math.BigDecimal;

public record OrderItemResponse(
        Long dishId,
        String dishName,
        BigDecimal unitPrice,
        Integer quantity,
        BigDecimal subTotal
) {}
