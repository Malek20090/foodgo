package tn.esprit.foodgo.recrutement_service.exception;

public class CandidatureNotFoundException extends RuntimeException {
    public CandidatureNotFoundException(Long id) {
        super("Candidature " + id + " introuvable");
    }
}
