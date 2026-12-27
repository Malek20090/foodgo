package tn.esprit.foodgo.notification;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = {
        "spring.cloud.config.enabled=false",   // pas besoin du Config Server pendant les tests
        "eureka.client.enabled=false"          // ni d'Eureka
})
class NotificationServiceApplicationTests {

    @Test
    void contextLoads() {
    }
}
