package tn.esprit.foodgo.payment_service.exception;

public class PaymentNotFoundException extends RuntimeException {
    public PaymentNotFoundException(Long paymentId) {
        super("Paiement introuvable " + paymentId);
    }
}
