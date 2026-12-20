package tn.esprit.foodgo.payment_service.exception;

public class OrderServiceUnavailableException extends RuntimeException {
    public OrderServiceUnavailableException() {
        super("order-service est indisponible, réessaie dans un instant");
    }
}
