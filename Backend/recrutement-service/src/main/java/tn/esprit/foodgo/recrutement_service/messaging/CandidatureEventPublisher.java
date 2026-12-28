package tn.esprit.foodgo.recrutement_service.messaging;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.AmqpException;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Envoie les événements de candidature sur RabbitMQ.
 * AFTER_COMMIT : le message part seulement si la candidature est bien enregistrée en base.
 */
@Component
public class CandidatureEventPublisher {

    private static final Logger log = LoggerFactory.getLogger(CandidatureEventPublisher.class);

    private final RabbitTemplate rabbitTemplate;

    public CandidatureEventPublisher(RabbitTemplate rabbitTemplate) {
        this.rabbitTemplate = rabbitTemplate;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void publish(CandidatureEvent event) {
        try {
            rabbitTemplate.convertAndSend(RabbitConfig.EXCHANGE, event.type(), event);
            log.info("Événement publié : {} (candidature {})", event.type(), event.candidatureId());
        } catch (AmqpException e) {
            // RabbitMQ arrêté : la candidature reste enregistrée, l'erreur est seulement journalisée
            log.error("Impossible de publier {} pour la candidature {} : {}",
                    event.type(), event.candidatureId(), e.getMessage());
        }
    }
}
