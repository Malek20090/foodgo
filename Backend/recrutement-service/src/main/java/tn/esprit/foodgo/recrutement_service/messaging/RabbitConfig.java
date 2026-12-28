package tn.esprit.foodgo.recrutement_service.messaging;

import org.springframework.amqp.core.TopicExchange;
import org.springframework.amqp.support.converter.JacksonJsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitConfig {

    public static final String EXCHANGE = "foodgo.events";

    /** Exchange de type topic partagé par tous les microservices FoodGo. */
    @Bean
    public TopicExchange foodgoExchange() {
        return new TopicExchange(EXCHANGE, true, false);
    }

    /** Les messages sont envoyés en JSON (lisibles par n'importe quel langage). */
    @Bean
    public MessageConverter jsonMessageConverter() {
        return new JacksonJsonMessageConverter();
    }
}
