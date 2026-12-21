package tn.esprit.foodgo.order_service.exception;

/** Commande incohérente : plat inconnu, indisponible ou d'un autre restaurant. */
public class InvalidOrderException extends RuntimeException {
    public InvalidOrderException(String message) {
        super(message);
    }
}
