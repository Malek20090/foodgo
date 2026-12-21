package tn.esprit.foodgo.order_service.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import tn.esprit.foodgo.order_service.messaging.OrderEvent;
import tn.esprit.foodgo.order_service.client.DishDto;
import tn.esprit.foodgo.order_service.client.RestaurantClient;
import tn.esprit.foodgo.order_service.dto.CreateOrderRequest;
import tn.esprit.foodgo.order_service.exception.InvalidOrderException;
import tn.esprit.foodgo.order_service.dto.OrderItemRequest;
import tn.esprit.foodgo.order_service.dto.OrderResponse;
import tn.esprit.foodgo.order_service.entity.Order;
import tn.esprit.foodgo.order_service.entity.OrderStatus;
import tn.esprit.foodgo.order_service.exception.InvalidStatusTransitionException;
import tn.esprit.foodgo.order_service.exception.OrderNotFoundException;
import tn.esprit.foodgo.order_service.mapper.OrderMapper;
import tn.esprit.foodgo.order_service.repository.OrderRepository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.mockito.ArgumentMatchers.argThat;

@ExtendWith(MockitoExtension.class)
class OrderServiceTest {

    @Mock
    private OrderRepository orderRepository;

    @Mock
    private RestaurantClient restaurantClient;

    @Mock
    private ApplicationEventPublisher eventPublisher;

    private OrderService orderService;

    @BeforeEach
    void setUp() {
        orderService = new OrderService(orderRepository, new OrderMapper(), restaurantClient, eventPublisher);
    }

    private Order orderWithStatus(OrderStatus status) {
        Order order = Order.builder().id(1L).clientId("client-1").restaurantId(1L)
                .deliveryAddress("Ariana").totalAmount(BigDecimal.TEN).status(status).build();
        when(orderRepository.findById(1L)).thenReturn(Optional.of(order));
        return order;
    }

    @Test
    @DisplayName("create : prix venant de restaurant-service, total calculé, statut CREATED")
    void create_computesTotal() {
        when(restaurantClient.getDishesByIds(any())).thenReturn(List.of(
                new DishDto(10L, 1L, "Pizza", new BigDecimal("15.50"), true),
                new DishDto(11L, 1L, "Coca", new BigDecimal("3.00"), true)));
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> {
            Order o = inv.getArgument(0);
            o.setId(1L);
            o.setStatus(OrderStatus.CREATED); // normalement fait par @PrePersist
            return o;
        });
        CreateOrderRequest request = new CreateOrderRequest(1L, "Ariana", List.of(
                new OrderItemRequest(10L, 2),
                new OrderItemRequest(11L, 1)));

        OrderResponse response = orderService.create(request, "client-1");

        assertThat(response.totalAmount()).isEqualByComparingTo("34.00");
        assertThat(response.items()).hasSize(2);
        assertThat(response.status()).isEqualTo(OrderStatus.CREATED);
        verify(eventPublisher).publishEvent(argThat((Object e) ->
                e instanceof OrderEvent oe && oe.type().equals("order.created")));
    }

    @Test
    @DisplayName("updateStatus : CREATED -> PAID est autorisé")
    void updateStatus_allowedTransition() {
        orderWithStatus(OrderStatus.CREATED);

        OrderResponse response = orderService.updateStatus(1L, OrderStatus.PAID);

        assertThat(response.status()).isEqualTo(OrderStatus.PAID);
        verify(eventPublisher).publishEvent(argThat((Object e) ->
                e instanceof OrderEvent oe && oe.type().equals("order.status.changed")));
    }

    @Test
    @DisplayName("updateStatus : PAID -> DELIVERED est interdit")
    void updateStatus_forbiddenTransition() {
        orderWithStatus(OrderStatus.PAID);

        assertThatThrownBy(() -> orderService.updateStatus(1L, OrderStatus.DELIVERED))
                .isInstanceOf(InvalidStatusTransitionException.class);
    }

    @Test
    @DisplayName("cancel : impossible une fois la commande livrée")
    void cancel_afterDelivery_isForbidden() {
        orderWithStatus(OrderStatus.DELIVERED);

        assertThatThrownBy(() -> orderService.cancel(1L))
                .isInstanceOf(InvalidStatusTransitionException.class);
    }

    @Test
    @DisplayName("getById : commande inexistante -> OrderNotFoundException")
    void getById_notFound() {
        when(orderRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> orderService.getById(99L))
                .isInstanceOf(OrderNotFoundException.class);
    }

    @Test
    @DisplayName("create : plat indisponible -> InvalidOrderException")
    void create_unavailableDish() {
        when(restaurantClient.getDishesByIds(any())).thenReturn(List.of(
                new DishDto(12L, 1L, "Lablabi", new BigDecimal("6.00"), false)));
        CreateOrderRequest request = new CreateOrderRequest(1L, "Ariana",
                List.of(new OrderItemRequest(12L, 1)));

        assertThatThrownBy(() -> orderService.create(request, "client-1"))
                .isInstanceOf(InvalidOrderException.class)
                .hasMessageContaining("indisponible");
    }

    @Test
    @DisplayName("create : plat d'un autre restaurant -> InvalidOrderException")
    void create_dishFromOtherRestaurant() {
        when(restaurantClient.getDishesByIds(any())).thenReturn(List.of(
                new DishDto(20L, 2L, "Burger", new BigDecimal("18.00"), true)));
        CreateOrderRequest request = new CreateOrderRequest(1L, "Ariana",
                List.of(new OrderItemRequest(20L, 1)));

        assertThatThrownBy(() -> orderService.create(request, "client-1"))
                .isInstanceOf(InvalidOrderException.class);
    }
    @Test
    @DisplayName("getById : un client ne peut pas voir la commande d'un autre client (403)")
    void getById_otherClient_isForbidden() {
        orderWithStatus(OrderStatus.CREATED);

        assertThatThrownBy(() -> orderService.getById(1L, "client-2"))
                .isInstanceOf(org.springframework.security.access.AccessDeniedException.class);
    }

    @Test
    @DisplayName("getById : le client propriétaire voit sa commande")
    void getById_owner_ok() {
        orderWithStatus(OrderStatus.CREATED);

        assertThat(orderService.getById(1L, "client-1").id()).isEqualTo(1L);
    }

    @Test
    @DisplayName("cancel : un client ne peut pas annuler la commande d'un autre client")
    void cancel_otherClient_isForbidden() {
        orderWithStatus(OrderStatus.CREATED);

        assertThatThrownBy(() -> orderService.cancel(1L, "client-2"))
                .isInstanceOf(org.springframework.security.access.AccessDeniedException.class);
    }
    @Test
    @DisplayName("markPaid : payment.completed fait passer la commande de CREATED à PAID")
    void markPaid_created_becomesPaid() {
        Order order = orderWithStatus(OrderStatus.CREATED);

        assertThat(orderService.markPaid(1L, BigDecimal.TEN)).isTrue();
        assertThat(order.getStatus()).isEqualTo(OrderStatus.PAID);
        verify(eventPublisher).publishEvent(any(OrderEvent.class));
    }

    @Test
    @DisplayName("markPaid : message reçu deux fois -> ignoré la 2e fois (idempotent)")
    void markPaid_alreadyPaid_isIgnored() {
        Order order = orderWithStatus(OrderStatus.PAID);

        assertThat(orderService.markPaid(1L, BigDecimal.TEN)).isFalse();
        assertThat(order.getStatus()).isEqualTo(OrderStatus.PAID);
    }

    @Test
    @DisplayName("getSummary : renvoie montant et statut pour payment-service")
    void getSummary_returnsAmountAndStatus() {
        orderWithStatus(OrderStatus.CREATED);

        var summary = orderService.getSummary(1L, null);

        assertThat(summary.totalAmount()).isEqualByComparingTo("10");
        assertThat(summary.status()).isEqualTo(OrderStatus.CREATED);
    }

    @Test
    @DisplayName("livraison : PICKED_UP puis DELIVERED font avancer la commande READY jusqu'à DELIVERED")
    void applyDeliveryStatus_followsDelivery() {
        Order order = orderWithStatus(OrderStatus.READY);

        assertThat(orderService.applyDeliveryStatus(1L, "PICKED_UP")).isTrue();
        assertThat(order.getStatus()).isEqualTo(OrderStatus.PICKED_UP);
        assertThat(orderService.applyDeliveryStatus(1L, "ON_THE_WAY")).isFalse(); // déjà PICKED_UP
        assertThat(orderService.applyDeliveryStatus(1L, "DELIVERED")).isTrue();
        assertThat(order.getStatus()).isEqualTo(OrderStatus.DELIVERED);
    }

    @Test
    @DisplayName("livraison : un statut reçu trop tôt (commande pas encore prête) est ignoré sans erreur")
    void applyDeliveryStatus_tooEarly_isIgnored() {
        Order order = orderWithStatus(OrderStatus.PAID);

        assertThat(orderService.applyDeliveryStatus(1L, "PICKED_UP")).isFalse();
        assertThat(orderService.applyDeliveryStatus(1L, "ASSIGNED")).isFalse();
        assertThat(order.getStatus()).isEqualTo(OrderStatus.PAID);
    }
}
