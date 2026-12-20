package tn.esprit.foodgo.order_service.messaging;

import org.springframework.amqp.core.Binding;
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
    public static final String PAYMENT_QUEUE = "order-service.payments";

    /** Exchange de type topic partagé par tous les microservices FoodGo. */
    @Bean
    public TopicExchange foodgoExchange() {
        return new TopicExchange(EXCHANGE, true, false);
    }

    @Bean
    public Queue paymentQueue() {
        return new Queue(PAYMENT_QUEUE, true);
    }

    /** "payment.*" : reçoit payment.completed et payment.failed. */
    @Bean
    public Binding paymentBinding(Queue paymentQueue, TopicExchange foodgoExchange) {
        return BindingBuilder.bind(paymentQueue).to(foodgoExchange).with("payment.*");
    }

    /** Les messages sont envoyés en JSON (lisibles par n'importe quel langage). */
    @Bean
    public MessageConverter jsonMessageConverter() {
        return new JacksonJsonMessageConverter();
    }
}
