package tn.esprit.foodgo.notification;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;

// Ni Config Server ni Eureka pendant les tests
@SpringBootTest(properties = {"spring.cloud.config.enabled=false", "eureka.client.enabled=false"})
@AutoConfigureMockMvc
class NotificationServiceApplicationTests {

    @Test
    void contextLoads() {
    }
}
