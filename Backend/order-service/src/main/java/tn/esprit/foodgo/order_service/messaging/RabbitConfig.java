package tn.esprit.foodgo.order_service.messaging;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.DirectExchange;
import org.springframework.amqp.core.QueueBuilder;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.amqp.support.converter.JacksonJsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitConfig {

    public static final String EXCHANGE = "foodgo.events";
    /** File propre à order-service : elle reçoit les événements de paiement. */
    public static final String PAYMENT_QUEUE = "order-service.payments.v2";
    /** Ancienne file (sans dead-letter) : supprimée au démarrage, voir RabbitMigration. */
    public static final String LEGACY_PAYMENT_QUEUE = "order-service.payments";
    /** Dead-letter : les messages qui provoquent une erreur atterrissent ici au lieu d'être perdus. */
    public static final String DEAD_LETTER_EXCHANGE = "foodgo.dlx";
    public static final String PAYMENT_DLQ = "order-service.payments.dlq";
    /** File qui reçoit les changements de statut de livraison (delivery-service). */
    public static final String DELIVERY_QUEUE = "order-service.deliveries";
    public static final String DELIVERY_DLQ = "order-service.deliveries.dlq";

    /** Exchange de type topic partagé par tous les microservices FoodGo. */
    @Bean
    public TopicExchange foodgoExchange() {
        return new TopicExchange(EXCHANGE, true, false);
    }

    /** La file principale renvoie ses messages en échec vers foodgo.dlx → order-service.payments.dlq. */
    @Bean
    public Queue paymentQueue() {
        return QueueBuilder.durable(PAYMENT_QUEUE)
                .deadLetterExchange(DEAD_LETTER_EXCHANGE)
                .deadLetterRoutingKey(PAYMENT_DLQ)
                .build();
    }

    @Bean
    public DirectExchange deadLetterExchange() {
        return new DirectExchange(DEAD_LETTER_EXCHANGE, true, false);
    }

    @Bean
    public Queue paymentDeadLetterQueue() {
        return QueueBuilder.durable(PAYMENT_DLQ).build();
    }

    @Bean
    public Binding paymentDeadLetterBinding(Queue paymentDeadLetterQueue, DirectExchange deadLetterExchange) {
        return BindingBuilder.bind(paymentDeadLetterQueue).to(deadLetterExchange).with(PAYMENT_DLQ);
    }

    /** "payment.*" : reçoit payment.completed et payment.failed. */
    @Bean
    public Binding paymentBinding(Queue paymentQueue, TopicExchange foodgoExchange) {
        return BindingBuilder.bind(paymentQueue).to(foodgoExchange).with("payment.*");
    }

    /** Livraisons : même principe que les paiements (dead-letter en cas d'erreur). */
    @Bean
    public Queue deliveryQueue() {
        return QueueBuilder.durable(DELIVERY_QUEUE)
                .deadLetterExchange(DEAD_LETTER_EXCHANGE)
                .deadLetterRoutingKey(DELIVERY_DLQ)
                .build();
    }

    @Bean
    public Queue deliveryDeadLetterQueue() {
        return QueueBuilder.durable(DELIVERY_DLQ).build();
    }

    @Bean
    public Binding deliveryDeadLetterBinding(Queue deliveryDeadLetterQueue, DirectExchange deadLetterExchange) {
        return BindingBuilder.bind(deliveryDeadLetterQueue).to(deadLetterExchange).with(DELIVERY_DLQ);
    }

    @Bean
    public Binding deliveryBinding(Queue deliveryQueue, TopicExchange foodgoExchange) {
        return BindingBuilder.bind(deliveryQueue).to(foodgoExchange).with("delivery.status.changed");
    }

    /** Les messages sont envoyés en JSON (lisibles par n'importe quel langage). */
    @Bean
    public MessageConverter jsonMessageConverter() {
        return new JacksonJsonMessageConverter();
    }
}
