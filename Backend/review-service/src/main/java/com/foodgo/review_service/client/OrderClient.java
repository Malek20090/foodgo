package com.foodgo.review_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

/**
 * Appel synchrone vers order-service (nom Eureka, pas d'URL en dur).
 * Sert à vérifier qu'un avis porte sur une commande LIVRÉE du client connecté.
 */
@FeignClient(name = "order-service")
public interface OrderClient {

    @GetMapping("/api/orders/{id}")
    OrderInfo getOrder(@PathVariable("id") Long id);
}
