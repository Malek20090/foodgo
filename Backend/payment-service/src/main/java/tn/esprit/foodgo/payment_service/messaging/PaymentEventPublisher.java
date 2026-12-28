package tn.esprit.foodgo.payment_service.messaging;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.AmqpException;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/** Le message part seulement après l'enregistrement du paiement en base (AFTER_COMMIT). */
@Slf4j
@Component
@RequiredArgsConstructor
public class PaymentEventPublisher {

    private final RabbitTemplate rabbitTemplate;

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void publish(PaymentEvent event) {
        try {
            rabbitTemplate.convertAndSend(RabbitConfig.EXCHANGE, event.type(), event);
            log.info("Événement publié : {} (commande {})", event.type(), event.orderId());
        } catch (AmqpException e) {
            log.error("Impossible de publier {} pour la commande {} : {}", event.type(), event.orderId(), e.getMessage());
        }
    }
}
