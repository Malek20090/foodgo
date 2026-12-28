package tn.esprit.foodgo.order_service.dto;

import tn.esprit.foodgo.order_service.entity.OrderStatus;

import java.time.LocalDateTime;

/** Une étape de la timeline : statut, auteur, heure. */
public record StatusHistoryResponse(OrderStatus status, String changedBy, LocalDateTime changedAt) {}
