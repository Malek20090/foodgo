package tn.esprit.foodgo.order_service.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import tn.esprit.foodgo.order_service.dto.CreateOrderRequest;
import tn.esprit.foodgo.order_service.dto.UpdateStatusRequest;
import tn.esprit.foodgo.order_service.entity.Order;
import tn.esprit.foodgo.order_service.service.OrderService;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Order create(@Valid @RequestBody CreateOrderRequest request) {
        return orderService.create(request);
    }

    @GetMapping
    public List<Order> getAll() {
        return orderService.getAll();
    }

    @GetMapping("/{id}")
    public Order getById(@PathVariable Long id) {
        return orderService.getById(id);
    }

    @GetMapping("/client/{clientId}")
    public List<Order> getByClient(@PathVariable String clientId) {
        return orderService.getByClient(clientId);
    }

    @GetMapping("/restaurant/{restaurantId}")
    public List<Order> getByRestaurant(@PathVariable Long restaurantId) {
        return orderService.getByRestaurant(restaurantId);
    }

    @PatchMapping("/{id}/status")
    public Order updateStatus(@PathVariable Long id, @Valid @RequestBody UpdateStatusRequest request) {
        return orderService.updateStatus(id, request.status());
    }

    @PatchMapping("/{id}/cancel")
    public Order cancel(@PathVariable Long id) {
        return orderService.cancel(id);
    }
}
