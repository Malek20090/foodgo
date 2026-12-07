package tn.esprit.foodgo.order_service.dto;

import jakarta.validation.constraints.NotNull;
import tn.esprit.foodgo.order_service.entity.OrderStatus;

public record UpdateStatusRequest(@NotNull OrderStatus status) {}
