package tn.esprit.foodgo.order_service.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.foodgo.order_service.dto.CreateOrderRequest;
import tn.esprit.foodgo.order_service.entity.Order;
import tn.esprit.foodgo.order_service.entity.OrderItem;
import tn.esprit.foodgo.order_service.entity.OrderStatus;
import tn.esprit.foodgo.order_service.exception.InvalidStatusTransitionException;
import tn.esprit.foodgo.order_service.exception.OrderNotFoundException;
import tn.esprit.foodgo.order_service.repository.OrderRepository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Set;

import static tn.esprit.foodgo.order_service.entity.OrderStatus.*;

@Service
@RequiredArgsConstructor
@Transactional
public class OrderService {

    // Transitions autorisées du cycle de vie
    private static final Map<OrderStatus, Set<OrderStatus>> TRANSITIONS = Map.of(
            CREATED,   Set.of(PAID, CANCELLED),
            PAID,      Set.of(ACCEPTED, CANCELLED),
            ACCEPTED,  Set.of(PREPARING, CANCELLED),
            PREPARING, Set.of(READY),
            READY,     Set.of(PICKED_UP),
            PICKED_UP, Set.of(DELIVERED),
            DELIVERED, Set.of(),
            CANCELLED, Set.of()
    );

    private final OrderRepository orderRepository;

    public Order create(CreateOrderRequest request) {
        Order order = Order.builder()
                .clientId(request.clientId())
                .restaurantId(request.restaurantId())
                .deliveryAddress(request.deliveryAddress())
                .build();

        request.items().forEach(i -> order.addItem(OrderItem.builder()
                .dishId(i.dishId())
                .dishName(i.dishName())
                .unitPrice(i.unitPrice())
                .quantity(i.quantity())
                .build()));

        order.setTotalAmount(order.getItems().stream()
                .map(OrderItem::getSubTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add));

        return orderRepository.save(order);
    }

    @Transactional(readOnly = true)
    public Order getById(Long id) {
        return orderRepository.findById(id).orElseThrow(() -> new OrderNotFoundException(id));
    }

    @Transactional(readOnly = true)
    public List<Order> getAll() {
        return orderRepository.findAll();
    }

    @Transactional(readOnly = true)
    public List<Order> getByClient(String clientId) {
        return orderRepository.findByClientId(clientId);
    }

    @Transactional(readOnly = true)
    public List<Order> getByRestaurant(Long restaurantId) {
        return orderRepository.findByRestaurantId(restaurantId);
    }

    public Order updateStatus(Long id, OrderStatus newStatus) {
        Order order = getById(id);
        if (!TRANSITIONS.get(order.getStatus()).contains(newStatus)) {
            throw new InvalidStatusTransitionException(order.getStatus(), newStatus);
        }
        order.setStatus(newStatus);
        return order;
    }

    public Order cancel(Long id) {
        return updateStatus(id, CANCELLED);
    }
}
