package tn.esprit.foodgo.notification;

import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.foodgo.notification.client.RestaurantClient;

/**
 * Base des tests : vraie base H2, mais ni Config Server, ni Eureka, ni RabbitMQ, ni restaurant-service.
 * Configuration commune = Spring ne démarre qu'une seule fois. Chaque test est annulé à la fin.
 */
@SpringBootTest(properties = {
        "spring.cloud.config.enabled=false",
        "eureka.client.enabled=false",
        "spring.rabbitmq.listener.simple.auto-startup=false"
})
@AutoConfigureMockMvc
@Transactional
public abstract class IntegrationTest {

    @MockitoBean
    protected RestaurantClient restaurantClient;
}
