package tn.esprit.foodgo.order_service.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.foodgo.order_service.dto.CreateOrderRequest;
import tn.esprit.foodgo.order_service.dto.OrderResponse;
import tn.esprit.foodgo.order_service.mapper.OrderMapper;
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
    private final OrderMapper orderMapper;

    public OrderResponse create(CreateOrderRequest request) {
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

        return orderMapper.toResponse(orderRepository.save(order));
    }

    @Transactional(readOnly = true)
    public OrderResponse getById(Long id) {
        return orderMapper.toResponse(findOrder(id));
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> getAll() {
        return orderRepository.findAll().stream().map(orderMapper::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> getByClient(String clientId) {
        return orderRepository.findByClientId(clientId).stream().map(orderMapper::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> getByRestaurant(Long restaurantId) {
        return orderRepository.findByRestaurantId(restaurantId).stream().map(orderMapper::toResponse).toList();
    }

    public OrderResponse updateStatus(Long id, OrderStatus newStatus) {
        Order order = findOrder(id);
        if (!TRANSITIONS.get(order.getStatus()).contains(newStatus)) {
            throw new InvalidStatusTransitionException(order.getStatus(), newStatus);
        }
        order.setStatus(newStatus);
        return orderMapper.toResponse(order);
    }

    public OrderResponse cancel(Long id) {
        return updateStatus(id, CANCELLED);
    }

    private Order findOrder(Long id) {
        return orderRepository.findById(id).orElseThrow(() -> new OrderNotFoundException(id));
    }
}
