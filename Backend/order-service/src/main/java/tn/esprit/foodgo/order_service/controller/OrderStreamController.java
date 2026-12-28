package tn.esprit.foodgo.order_service.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import tn.esprit.foodgo.order_service.service.OrderService;
import tn.esprit.foodgo.order_service.service.OrderStreamService;

/** Suivi en temps réel d'une commande (Server-Sent Events). */
@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderStreamController {

    private final OrderService orderService;
    private final OrderStreamService streamService;

    @GetMapping(value = "/{id}/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter stream(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt, Authentication auth) {
        // même règle que GET /{id} : on ne suit que ses propres commandes
        orderService.getById(id, OrderAccess.ownerIdIfClient(jwt, auth));
        return streamService.subscribe(id);
    }
}
