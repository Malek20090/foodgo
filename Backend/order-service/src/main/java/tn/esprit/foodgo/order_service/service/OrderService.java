package tn.esprit.foodgo.order_service.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.foodgo.order_service.client.DishDto;
import tn.esprit.foodgo.order_service.client.RestaurantClient;
import tn.esprit.foodgo.order_service.dto.CreateOrderRequest;
import tn.esprit.foodgo.order_service.dto.OrderItemRequest;
import tn.esprit.foodgo.order_service.exception.InvalidOrderException;
import tn.esprit.foodgo.order_service.dto.OrderResponse;
import tn.esprit.foodgo.order_service.dto.OrderSummaryResponse;
import tn.esprit.foodgo.order_service.mapper.OrderMapper;
import tn.esprit.foodgo.order_service.messaging.OrderEvent;
import tn.esprit.foodgo.order_service.entity.Order;
import tn.esprit.foodgo.order_service.entity.OrderItem;
import tn.esprit.foodgo.order_service.entity.OrderStatus;
import tn.esprit.foodgo.order_service.exception.InvalidStatusTransitionException;
import tn.esprit.foodgo.order_service.exception.OrderNotFoundException;
import tn.esprit.foodgo.order_service.repository.OrderRepository;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import static tn.esprit.foodgo.order_service.entity.OrderStatus.*;

@Slf4j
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
    private final RestaurantClient restaurantClient;
    private final ApplicationEventPublisher eventPublisher;

    public OrderResponse create(CreateOrderRequest request, String clientId) {
        // 1. Appel synchrone (OpenFeign) : nom, prix et disponibilité des plats
        List<Long> dishIds = request.items().stream().map(OrderItemRequest::dishId).distinct().toList();
        Map<Long, DishDto> dishes = restaurantClient.getDishesByIds(dishIds).stream()
                .collect(Collectors.toMap(DishDto::id, Function.identity()));

        // 2. Construction de la commande avec les prix officiels du restaurant
        Order order = Order.builder()
                .clientId(clientId)
                .restaurantId(request.restaurantId())
                .deliveryAddress(request.deliveryAddress())
                .build();

        for (OrderItemRequest item : request.items()) {
            DishDto dish = validateDish(dishes.get(item.dishId()), item.dishId(), request.restaurantId());
            order.addItem(OrderItem.builder()
                    .dishId(dish.id())
                    .dishName(dish.name())
                    .unitPrice(dish.price())
                    .quantity(item.quantity())
                    .build());
        }

        order.setTotalAmount(order.getItems().stream()
                .map(OrderItem::getSubTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add));

        Order saved = orderRepository.save(order);
        eventPublisher.publishEvent(toEvent("order.created", saved));
        return orderMapper.toResponse(saved);
    }

    private DishDto validateDish(DishDto dish, Long dishId, Long restaurantId) {
        if (dish == null) {
            throw new InvalidOrderException("Plat inconnu : " + dishId);
        }
        if (!dish.restaurantId().equals(restaurantId)) {
            throw new InvalidOrderException("Le plat " + dishId + " n'appartient pas au restaurant " + restaurantId);
        }
        if (!dish.available()) {
            throw new InvalidOrderException("Plat indisponible : " + dish.name());
        }
        return dish;
    }

    @Transactional(readOnly = true)
    public OrderResponse getById(Long id) {
        return orderMapper.toResponse(findOrder(id));
    }

    /**
     * Détail d'une commande pour un utilisateur.
     * @param ownerId le "sub" du client si l'appelant est un simple client (il ne voit que SES commandes),
     *                ou null pour un restaurateur, un livreur ou un admin.
     */
    @Transactional(readOnly = true)
    public OrderResponse getById(Long id, String ownerId) {
        return orderMapper.toResponse(checkOwner(findOrder(id), ownerId));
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
        String type = newStatus == CANCELLED ? "order.cancelled" : "order.status.changed";
        eventPublisher.publishEvent(toEvent(type, order));
        return orderMapper.toResponse(order);
    }

    public OrderResponse cancel(Long id) {
        return updateStatus(id, CANCELLED);
    }

    /** Résumé pour payment-service (même règle : un client ne voit que ses commandes). */
    @Transactional(readOnly = true)
    public OrderSummaryResponse getSummary(Long id, String ownerId) {
        Order order = checkOwner(findOrder(id), ownerId);
        return new OrderSummaryResponse(order.getId(), order.getClientId(), order.getRestaurantId(),
                order.getStatus(), order.getTotalAmount());
    }

    /**
     * Appelé quand payment-service confirme le paiement.
     * Idempotent : si le message arrive deux fois, la 2e fois on ne fait rien.
     * @return true si la commande vient de passer à PAID
     */
    public boolean markPaid(Long id, BigDecimal amount) {
        Order order = findOrder(id);
        if (order.getStatus() != CREATED) {
            log.info("Commande {} déjà au statut {} : paiement ignoré", id, order.getStatus());
            return false;
        }
        if (amount != null && amount.compareTo(order.getTotalAmount()) != 0) {
            log.warn("Commande {} : montant payé {} différent du total {}", id, amount, order.getTotalAmount());
        }
        updateStatus(id, PAID);
        return true;
    }

    /**
     * Appelé quand delivery-service change le statut d'une livraison.
     * PICKED_UP / ON_THE_WAY -> commande PICKED_UP ; DELIVERED -> commande DELIVERED.
     * Tolérant et idempotent : un message en double ou trop tôt est ignoré (log), sans erreur.
     * @return true si le statut de la commande a changé
     */
    public boolean applyDeliveryStatus(Long id, String deliveryStatus) {
        Order order = findOrder(id);
        OrderStatus target = switch (deliveryStatus) {
            case "PICKED_UP", "ON_THE_WAY" -> PICKED_UP;
            case "DELIVERED" -> DELIVERED;
            default -> null; // PENDING, ASSIGNED : rien à faire côté commande
        };
        if (target == null || order.getStatus() == target) {
            return false;
        }
        // Livré sans "récupéré" reçu avant : on passe par PICKED_UP pour respecter le cycle de vie
        if (target == DELIVERED && order.getStatus() == READY) {
            updateStatus(id, PICKED_UP);
        }
        if (!TRANSITIONS.get(order.getStatus()).contains(target)) {
            log.info("Commande {} au statut {} : livraison {} ignorée", id, order.getStatus(), deliveryStatus);
            return false;
        }
        updateStatus(id, target);
        return true;
    }

    /** Annulation par un client : seulement sa propre commande (ownerId null = admin). */
    public OrderResponse cancel(Long id, String ownerId) {
        checkOwner(findOrder(id), ownerId);
        return updateStatus(id, CANCELLED);
    }

    private Order checkOwner(Order order, String ownerId) {
        if (ownerId != null && !ownerId.equals(order.getClientId())) {
            throw new AccessDeniedException("Cette commande appartient à un autre client");
        }
        return order;
    }

    private OrderEvent toEvent(String type, Order order) {
        return new OrderEvent(UUID.randomUUID(), type, order.getId(), order.getClientId(),
                order.getRestaurantId(), order.getStatus(), order.getTotalAmount(),
                order.getDeliveryAddress(), Instant.now());
    }

    private Order findOrder(Long id) {
        return orderRepository.findById(id).orElseThrow(() -> new OrderNotFoundException(id));
    }
}
