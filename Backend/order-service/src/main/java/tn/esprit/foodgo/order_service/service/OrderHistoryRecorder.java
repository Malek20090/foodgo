package tn.esprit.foodgo.order_service.service;

import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import tn.esprit.foodgo.order_service.entity.OrderStatus;
import tn.esprit.foodgo.order_service.entity.OrderStatusHistory;
import tn.esprit.foodgo.order_service.messaging.OrderEvent;
import tn.esprit.foodgo.order_service.repository.OrderStatusHistoryRepository;

import java.time.LocalDateTime;
import java.time.ZoneId;

/**
 * Enregistre l'historique à partir des événements déjà publiés par OrderService
 * (order.created, order.status.changed, order.cancelled) : OrderService n'a pas besoin de changer.
 * BEFORE_COMMIT : l'historique est écrit dans la même transaction que la commande.
 */
@Component
@RequiredArgsConstructor
public class OrderHistoryRecorder {

    private final OrderStatusHistoryRepository historyRepository;

    @TransactionalEventListener(phase = TransactionPhase.BEFORE_COMMIT)
    public void record(OrderEvent event) {
        historyRepository.save(OrderStatusHistory.builder()
                .orderId(event.orderId())
                .status(event.status())
                .changedBy(actor(event.status()))
                .changedAt(LocalDateTime.ofInstant(event.occurredAt(), ZoneId.systemDefault()))
                .build());
    }

    /** L'utilisateur connecté, sinon l'acteur technique qui a provoqué le changement. */
    private static String actor(OrderStatus status) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.isAuthenticated() && auth.getName() != null && !"anonymousUser".equals(auth.getName())) {
            return auth.getName(); // preferred_username du token Keycloak
        }
        return switch (status) {
            case PAID -> "payment-service";
            case PICKED_UP, DELIVERED -> "delivery-service";
            case CANCELLED -> "annulation automatique";
            default -> "système";
        };
    }
}
