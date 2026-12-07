package tn.esprit.foodgo.order_service.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI orderServiceOpenAPI() {
        return new OpenAPI().info(new Info()
                .title("FoodGo – order-service")
                .description("Gestion des commandes et de leur cycle de vie (MS2)")
                .version("v1"));
    }
}
