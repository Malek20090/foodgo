package tn.esprit.foodgo.order_service.messaging;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.AmqpException;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Envoie les événements de commande sur RabbitMQ.
 * AFTER_COMMIT : le message part seulement si la commande est bien enregistrée en base.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class OrderEventPublisher {

    private final RabbitTemplate rabbitTemplate;

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void publish(OrderEvent event) {
        try {
            rabbitTemplate.convertAndSend(RabbitConfig.EXCHANGE, event.type(), event);
            log.info("Événement publié : {} (commande {})", event.type(), event.orderId());
        } catch (AmqpException e) {
            // RabbitMQ arrêté : la commande reste valide, l'erreur est seulement journalisée
            log.error("Impossible de publier {} pour la commande {} : {}", event.type(), event.orderId(), e.getMessage());
        }
    }
}
