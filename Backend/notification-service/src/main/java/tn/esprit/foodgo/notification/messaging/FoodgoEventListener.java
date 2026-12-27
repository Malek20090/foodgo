package tn.esprit.foodgo.notification.messaging;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;
import tn.esprit.foodgo.notification.service.EventNotifier;

/** Reçoit les messages RabbitMQ et les passe à EventNotifier. */
@Slf4j
@Component
@RequiredArgsConstructor
public class FoodgoEventListener {

    private final EventNotifier notifier;

    @RabbitListener(queues = RabbitConfig.QUEUE)
    public void onEvent(FoodgoEvent event) {
        log.info("Événement reçu : {} (commande {}, statut {})", event.type(), event.orderId(), event.status());
        notifier.handle(event);
    }
}
