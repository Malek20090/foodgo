package tn.esprit.foodgo.payment_service.exception;

/** Paiement impossible dans l'état actuel (commande déjà payée, annulée…) → 409. */
public class PaymentRefusedException extends RuntimeException {
    public PaymentRefusedException(String message) {
        super(message);
    }
}
