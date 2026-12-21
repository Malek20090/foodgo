package tn.esprit.foodgo.order_service.config;

import org.springframework.cloud.openfeign.EnableFeignClients;
import org.springframework.context.annotation.Configuration;

/**
 * Active les clients OpenFeign (RestaurantClient).
 * Dans une classe à part (et pas sur OrderServiceApplication) pour que les tests @WebMvcTest,
 * qui ne chargent que la couche web, ne cherchent pas à créer les clients Feign.
 */
@Configuration
@EnableFeignClients(basePackages = "tn.esprit.foodgo.order_service.client")
public class FeignConfig {
}
