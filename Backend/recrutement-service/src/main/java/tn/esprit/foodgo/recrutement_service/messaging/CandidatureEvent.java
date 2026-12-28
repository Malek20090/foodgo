package tn.esprit.foodgo.recrutement_service.messaging;

import tn.esprit.foodgo.recrutement_service.entity.Candidature;
import tn.esprit.foodgo.recrutement_service.entity.StatutCandidature;
import tn.esprit.foodgo.recrutement_service.entity.TypeCandidature;

import java.time.Instant;
import java.util.UUID;

/**
 * Événement publié sur RabbitMQ (exchange "foodgo.events").
 * type = candidature.created ou candidature.decided.
 * eventId permet aux consommateurs (notification-service) d'ignorer un message reçu deux fois.
 */
public record CandidatureEvent(
        UUID eventId,
        String type,
        Long candidatureId,
        TypeCandidature candidatureType,   // LIVREUR ou RESTAURANT
        String fullName,
        String phone,
        String city,
        StatutCandidature status,          // EN_ATTENTE, ACCEPTEE ou REFUSEE
        Instant occurredAt
) {
    public static final String CREATED = "candidature.created";
    public static final String DECIDED = "candidature.decided";

    public static CandidatureEvent of(String type, Candidature c) {
        return new CandidatureEvent(UUID.randomUUID(), type, c.getId(), c.getType(),
                c.getFullName(), c.getPhone(), c.getCity(), c.getStatus(), Instant.now());
    }
}
