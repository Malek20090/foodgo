package tn.esprit.foodgo.order_service.messaging;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.AmqpRejectAndDontRequeueException;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;
import tn.esprit.foodgo.order_service.exception.OrderNotFoundException;
import tn.esprit.foodgo.order_service.service.OrderService;

/**
 * Écoute les paiements : quand payment-service publie "payment.completed",
 * la commande passe automatiquement de CREATED à PAID.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class PaymentEventListener {

    private final OrderService orderService;

    @RabbitListener(queues = RabbitConfig.PAYMENT_QUEUE)
    public void onPaymentEvent(PaymentEvent event) {
        log.info("Événement paiement reçu : {} pour la commande {}", event.type(), event.orderId());
        if (!"payment.completed".equals(event.type()) || event.orderId() == null) {
            return; // payment.failed : la commande reste CREATED, le client peut réessayer
        }
        try {
            orderService.markPaid(event.orderId(), event.amount());
        } catch (OrderNotFoundException e) {
            // message rejeté sans le remettre dans la file : il part dans la dead-letter queue
            // (order-service.payments.dlq) où on peut l'examiner dans l'interface RabbitMQ
            log.warn("Paiement reçu pour une commande inconnue : {} → dead-letter queue", event.orderId());
            throw new AmqpRejectAndDontRequeueException("Commande inconnue : " + event.orderId(), e);
        }
    }
}
