package tn.esprit.foodgo.order_service.messaging;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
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
            // on ne relance pas le message : il serait rejeté à l'infini
            log.warn("Paiement reçu pour une commande inconnue : {}", event.orderId());
        }
    }
}
