package tn.esprit.foodgo.payment_service.client;

import feign.FeignException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cloud.openfeign.FallbackFactory;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Component;
import tn.esprit.foodgo.payment_service.exception.OrderNotFoundException;
import tn.esprit.foodgo.payment_service.exception.OrderServiceUnavailableException;

/**
 * Circuit breaker : traduit la réponse d'order-service en erreur claire.
 * 404 → commande inconnue, 403 → commande d'un autre client, le reste → service indisponible (503).
 */
@Slf4j
@Component
public class OrderClientFallbackFactory implements FallbackFactory<OrderClient> {

    @Override
    public OrderClient create(Throwable cause) {
        return (orderId, token) -> {
            if (cause instanceof FeignException.NotFound) {
                throw new OrderNotFoundException(orderId);
            }
            if (cause instanceof FeignException.Forbidden) {
                throw new AccessDeniedException("Cette commande appartient à un autre client");
            }
            log.warn("order-service indisponible ({}), paiement refusé", cause.toString());
            throw new OrderServiceUnavailableException();
        };
    }
}
