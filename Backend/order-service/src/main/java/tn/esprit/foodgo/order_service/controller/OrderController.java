package tn.esprit.foodgo.order_service.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import tn.esprit.foodgo.order_service.dto.CreateOrderRequest;
import tn.esprit.foodgo.order_service.dto.UpdateStatusRequest;
import tn.esprit.foodgo.order_service.dto.OrderResponse;
import tn.esprit.foodgo.order_service.dto.OrderSummaryResponse;
import tn.esprit.foodgo.order_service.service.OrderService;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public OrderResponse create(@Valid @RequestBody CreateOrderRequest request,
                                @AuthenticationPrincipal Jwt jwt) {
        // "sub" = identifiant unique de l'utilisateur dans Keycloak
        return orderService.create(request, jwt.getSubject());
    }

    @GetMapping("/me")
    public List<OrderResponse> myOrders(@AuthenticationPrincipal Jwt jwt) {
        return orderService.getByClient(jwt.getSubject());
    }

    @GetMapping
    public List<OrderResponse> getAll() {
        return orderService.getAll();
    }

    @GetMapping("/{id}")
    public OrderResponse getById(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt, Authentication auth) {
        return orderService.getById(id, ownerIdIfClient(jwt, auth));
    }

    @GetMapping("/client/{clientId}")
    public List<OrderResponse> getByClient(@PathVariable String clientId) {
        return orderService.getByClient(clientId);
    }

    @GetMapping("/restaurant/{restaurantId}")
    public List<OrderResponse> getByRestaurant(@PathVariable Long restaurantId) {
        return orderService.getByRestaurant(restaurantId);
    }

    @PatchMapping("/{id}/status")
    public OrderResponse updateStatus(@PathVariable Long id, @Valid @RequestBody UpdateStatusRequest request) {
        return orderService.updateStatus(id, request.status());
    }

    @PatchMapping("/{id}/cancel")
    public OrderResponse cancel(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt, Authentication auth) {
        return orderService.cancel(id, ownerIdIfClient(jwt, auth));
    }

    /** Résumé (montant + statut) : utilisé par payment-service via OpenFeign. */
    @GetMapping("/{id}/summary")
    public OrderSummaryResponse summary(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt, Authentication auth) {
        return orderService.getSummary(id, ownerIdIfClient(jwt, auth));
    }

    /**
     * Un simple client est limité à ses propres commandes : on renvoie son "sub".
     * Restaurateur, livreur et admin voient toutes les commandes : on renvoie null.
     */
    private static String ownerIdIfClient(Jwt jwt, Authentication auth) {
        boolean staff = auth.getAuthorities().stream().anyMatch(a -> switch (a.getAuthority()) {
            case "ROLE_ADMIN", "ROLE_RESTAURANT_OWNER", "ROLE_COURIER" -> true;
            default -> false;
        });
        return staff ? null : jwt.getSubject();
    }
}
