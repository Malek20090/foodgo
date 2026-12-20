package tn.esprit.foodgo.payment_service.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import tn.esprit.foodgo.payment_service.dto.CreatePaymentRequest;
import tn.esprit.foodgo.payment_service.dto.PaymentResponse;
import tn.esprit.foodgo.payment_service.service.PaymentService;

import java.util.List;

@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService paymentService;

    /** Payer une commande. Le token est transmis à order-service pour lire la commande. */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PaymentResponse pay(@Valid @RequestBody CreatePaymentRequest request, @AuthenticationPrincipal Jwt jwt) {
        return paymentService.pay(request, jwt.getSubject(), "Bearer " + jwt.getTokenValue());
    }

    @GetMapping("/me")
    public List<PaymentResponse> mine(@AuthenticationPrincipal Jwt jwt) {
        return paymentService.getMine(jwt.getSubject());
    }

    @GetMapping
    public List<PaymentResponse> all() {
        return paymentService.getAll();
    }

    @GetMapping("/{id}")
    public PaymentResponse getById(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt, Authentication auth) {
        return paymentService.getById(id, ownerIdIfClient(jwt, auth));
    }

    @GetMapping("/order/{orderId}")
    public List<PaymentResponse> byOrder(@PathVariable Long orderId, @AuthenticationPrincipal Jwt jwt, Authentication auth) {
        return paymentService.getByOrder(orderId, ownerIdIfClient(jwt, auth));
    }

    @PostMapping("/{id}/refund")
    public PaymentResponse refund(@PathVariable Long id) {
        return paymentService.refund(id);
    }

    /** Un client ne voit que ses paiements ; l'admin voit tout (null = pas de filtre). */
    private static String ownerIdIfClient(Jwt jwt, Authentication auth) {
        boolean admin = auth.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
        return admin ? null : jwt.getSubject();
    }
}
