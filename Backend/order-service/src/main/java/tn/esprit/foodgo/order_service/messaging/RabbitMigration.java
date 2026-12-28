package tn.esprit.foodgo.order_service.messaging;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.core.AmqpAdmin;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/**
 * Migration : l'ancienne file "order-service.payments" (sans dead-letter) recevait aussi payment.*.
 * On la supprime au démarrage pour qu'elle ne se remplisse pas pour rien.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class RabbitMigration {

    private final AmqpAdmin amqpAdmin;

    @EventListener(ApplicationReadyEvent.class)
    public void removeLegacyQueue() {
        try {
            if (amqpAdmin.getQueueInfo(RabbitConfig.LEGACY_PAYMENT_QUEUE) != null) {
                amqpAdmin.deleteQueue(RabbitConfig.LEGACY_PAYMENT_QUEUE);
                log.info("Ancienne file {} supprimée (remplacée par {})", RabbitConfig.LEGACY_PAYMENT_QUEUE, RabbitConfig.PAYMENT_QUEUE);
            }
        } catch (RuntimeException e) {
            log.debug("RabbitMQ indisponible, migration ignorée : {}", e.getMessage());
        }
    }
}
