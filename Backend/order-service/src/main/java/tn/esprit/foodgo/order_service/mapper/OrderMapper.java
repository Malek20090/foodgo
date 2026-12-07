package tn.esprit.foodgo.order_service.mapper;

import org.springframework.stereotype.Component;
import tn.esprit.foodgo.order_service.dto.OrderItemResponse;
import tn.esprit.foodgo.order_service.dto.OrderResponse;
import tn.esprit.foodgo.order_service.entity.Order;
import tn.esprit.foodgo.order_service.entity.OrderItem;

@Component
public class OrderMapper {

    public OrderResponse toResponse(Order order) {
        return new OrderResponse(
                order.getId(),
                order.getClientId(),
                order.getRestaurantId(),
                order.getStatus(),
                order.getDeliveryAddress(),
                order.getTotalAmount(),
                order.getCreatedAt(),
                order.getUpdatedAt(),
                order.getItems().stream().map(this::toResponse).toList()
        );
    }

    private OrderItemResponse toResponse(OrderItem item) {
        return new OrderItemResponse(
                item.getDishId(),
                item.getDishName(),
                item.getUnitPrice(),
                item.getQuantity(),
                item.getSubTotal()
        );
    }
}
