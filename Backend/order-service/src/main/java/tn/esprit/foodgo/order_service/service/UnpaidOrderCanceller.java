package tn.esprit.foodgo.order_service.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import tn.esprit.foodgo.order_service.entity.Order;
import tn.esprit.foodgo.order_service.entity.OrderStatus;
import tn.esprit.foodgo.order_service.repository.OrderRepository;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Toutes les minutes : une commande restée CREATED (pas payée) plus de N minutes est annulée.
 * Comme dans les vraies applis : le restaurant ne voit pas de commandes « fantômes ».
 * L'annulation passe par OrderService : l'événement order.cancelled et l'historique suivent.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class UnpaidOrderCanceller {

    private final OrderRepository orderRepository;
    private final OrderService orderService;

    @Value("${foodgo.orders.unpaid-timeout-minutes:15}")
    private long timeoutMinutes;

    @Scheduled(fixedDelayString = "${foodgo.orders.unpaid-check-ms:60000}", initialDelay = 30000)
    public void cancelUnpaidOrders() {
        LocalDateTime limit = LocalDateTime.now().minusMinutes(timeoutMinutes);
        List<Order> expired = orderRepository.findByStatusAndCreatedAtBefore(OrderStatus.CREATED, limit);
        for (Order order : expired) {
            try {
                orderService.updateStatus(order.getId(), OrderStatus.CANCELLED);
                log.info("Commande {} annulée automatiquement : non payée après {} min", order.getId(), timeoutMinutes);
            } catch (RuntimeException e) {
                // payée entre-temps (statut changé) : on l'ignore
                log.debug("Commande {} non annulée : {}", order.getId(), e.getMessage());
            }
        }
    }
}
