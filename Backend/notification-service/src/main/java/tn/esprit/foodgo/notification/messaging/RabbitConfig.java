package tn.esprit.foodgo.notification.messaging;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.Declarables;
import org.springframework.amqp.core.DirectExchange;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.QueueBuilder;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.amqp.support.converter.JacksonJsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Notre file RabbitMQ, branchée sur l'exchange commun "foodgo.events". */
@Configuration
public class RabbitConfig {

    public static final String EXCHANGE = "foodgo.events";
    public static final String QUEUE = "notification-service.events";
    /** Les messages en erreur vont ici au lieu d'être perdus ou relus à l'infini. */
    public static final String DEAD_LETTER_EXCHANGE = "foodgo.dlx";
    public static final String DLQ = "notification-service.events.dlq";

    @Bean
    public Declarables notificationTopology() {
        TopicExchange exchange = new TopicExchange(EXCHANGE, true, false);
        DirectExchange deadLetterExchange = new DirectExchange(DEAD_LETTER_EXCHANGE, true, false);
        Queue queue = QueueBuilder.durable(QUEUE)
                .deadLetterExchange(DEAD_LETTER_EXCHANGE)
                .deadLetterRoutingKey(DLQ)
                .build();
        Queue dlq = QueueBuilder.durable(DLQ).build();
        Binding dlqBinding = BindingBuilder.bind(dlq).to(deadLetterExchange).with(DLQ);
        return new Declarables(exchange, deadLetterExchange, queue, dlq, dlqBinding,
                BindingBuilder.bind(queue).to(exchange).with("order.#"),
                BindingBuilder.bind(queue).to(exchange).with("payment.*"),
                BindingBuilder.bind(queue).to(exchange).with("delivery.status.changed"),
                BindingBuilder.bind(queue).to(exchange).with("reclamation.created"),
                BindingBuilder.bind(queue).to(exchange).with("reclamation.status.changed"));
    }

    @Bean
    public MessageConverter jsonMessageConverter() {
        return new JacksonJsonMessageConverter();
    }
}
