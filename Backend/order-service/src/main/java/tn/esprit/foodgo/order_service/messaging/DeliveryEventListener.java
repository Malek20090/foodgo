package tn.esprit.foodgo.order_service.messaging;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.AmqpRejectAndDontRequeueException;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;
import tn.esprit.foodgo.order_service.exception.OrderNotFoundException;
import tn.esprit.foodgo.order_service.service.OrderService;

/**
 * Écoute delivery-service : quand le livreur récupère puis livre la commande,
 * la commande passe à PICKED_UP puis DELIVERED (le client le voit en direct dans le suivi).
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class DeliveryEventListener {

    private final OrderService orderService;

    @RabbitListener(queues = RabbitConfig.DELIVERY_QUEUE)
    public void onDeliveryEvent(DeliveryEvent event) {
        log.info("Événement livraison reçu : {} pour la commande {}", event.status(), event.orderId());
        if (event.orderId() == null || event.status() == null) {
            return;
        }
        try {
            orderService.applyDeliveryStatus(event.orderId(), event.status());
        } catch (OrderNotFoundException e) {
            log.warn("Livraison reçue pour une commande inconnue : {} → dead-letter queue", event.orderId());
            throw new AmqpRejectAndDontRequeueException("Commande inconnue : " + event.orderId(), e);
        }
    }
}
