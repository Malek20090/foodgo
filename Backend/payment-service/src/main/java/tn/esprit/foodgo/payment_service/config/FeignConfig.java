package tn.esprit.foodgo.payment_service.config;

import org.springframework.cloud.openfeign.EnableFeignClients;
import org.springframework.context.annotation.Configuration;

/**
 * Active le client OpenFeign vers order-service.
 * Dans une classe à part pour que les tests @WebMvcTest (couche web seule) ne créent pas le client Feign.
 */
@Configuration
@EnableFeignClients(basePackages = "tn.esprit.foodgo.payment_service.client")
public class FeignConfig {
}
