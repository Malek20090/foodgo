package com.foodgo.review_service.config;

import feign.RequestInterceptor;
import org.springframework.cloud.openfeign.EnableFeignClients;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

/**
 * OpenFeign : clients dans le package "client".
 * Le token du client est transmis à order-service, qui applique sa propre règle
 * (un client ne voit que ses commandes).
 */
@Configuration
@EnableFeignClients(basePackages = "com.foodgo.review_service.client")
public class FeignConfig {

    @Bean
    public RequestInterceptor forwardAuthorization() {
        return template -> {
            if (RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attrs) {
                String auth = attrs.getRequest().getHeader("Authorization");
                if (auth != null) {
                    template.header("Authorization", auth);
                }
            }
        };
    }
}
