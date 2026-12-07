package tn.esprit.foodgo.order_service.exception;

import tn.esprit.foodgo.order_service.entity.OrderStatus;

public class InvalidStatusTransitionException extends RuntimeException {
    public InvalidStatusTransitionException(OrderStatus from, OrderStatus to) {
        super("Transition interdite : " + from + " -> " + to);
    }
}
