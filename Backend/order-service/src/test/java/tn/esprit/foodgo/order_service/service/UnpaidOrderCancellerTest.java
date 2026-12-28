package tn.esprit.foodgo.order_service.service;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;
import tn.esprit.foodgo.order_service.entity.Order;
import tn.esprit.foodgo.order_service.entity.OrderStatus;
import tn.esprit.foodgo.order_service.exception.InvalidStatusTransitionException;
import tn.esprit.foodgo.order_service.repository.OrderRepository;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UnpaidOrderCancellerTest {

    @Mock private OrderRepository orderRepository;
    @Mock private OrderService orderService;
    @InjectMocks private UnpaidOrderCanceller canceller;

    @Test
    @DisplayName("Les commandes non payées depuis plus de 15 min sont annulées, une erreur n'arrête pas les autres")
    void cancelsExpiredOrders() {
        ReflectionTestUtils.setField(canceller, "timeoutMinutes", 15L);
        when(orderRepository.findByStatusAndCreatedAtBefore(eq(OrderStatus.CREATED), any()))
                .thenReturn(List.of(Order.builder().id(1L).build(), Order.builder().id(2L).build()));
        when(orderService.updateStatus(1L, OrderStatus.CANCELLED))
                .thenThrow(new InvalidStatusTransitionException(OrderStatus.PAID, OrderStatus.CANCELLED));

        canceller.cancelUnpaidOrders();

        verify(orderService).updateStatus(1L, OrderStatus.CANCELLED);
        verify(orderService).updateStatus(2L, OrderStatus.CANCELLED);
    }
}
