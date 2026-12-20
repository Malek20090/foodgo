package tn.esprit.foodgo.payment_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;

/**
 * Appel synchrone vers order-service (trouvé par son nom dans Eureka).
 * Le token du client est transmis tel quel : order-service vérifie que la commande est bien à lui.
 */
@FeignClient(name = "order-service", fallbackFactory = OrderClientFallbackFactory.class)
public interface OrderClient {

    @GetMapping("/api/orders/{id}/summary")
    OrderSummary getSummary(@PathVariable("id") Long orderId, @RequestHeader("Authorization") String bearerToken);
}
