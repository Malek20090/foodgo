package tn.esprit.foodgo.order_service.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import tn.esprit.foodgo.order_service.dto.StatusHistoryResponse;
import tn.esprit.foodgo.order_service.repository.OrderStatusHistoryRepository;
import tn.esprit.foodgo.order_service.service.OrderService;

import java.util.List;

/** Historique des statuts d'une commande (timeline du suivi). */
@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderHistoryController {

    private final OrderService orderService;
    private final OrderStatusHistoryRepository historyRepository;

    @GetMapping("/{id}/history")
    public List<StatusHistoryResponse> history(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt, Authentication auth) {
        // même règle que GET /{id} : un client ne voit que ses commandes (404 / 403 sinon)
        orderService.getById(id, OrderAccess.ownerIdIfClient(jwt, auth));
        return historyRepository.findByOrderIdOrderByChangedAtAscIdAsc(id).stream()
                .map(h -> new StatusHistoryResponse(h.getStatus(), h.getChangedBy(), h.getChangedAt()))
                .toList();
    }
}
