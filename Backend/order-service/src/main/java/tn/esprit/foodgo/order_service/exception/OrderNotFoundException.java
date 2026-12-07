package tn.esprit.foodgo.order_service.exception;

public class OrderNotFoundException extends RuntimeException {
    public OrderNotFoundException(Long id) {
        super("Commande introuvable : " + id);
    }
}
