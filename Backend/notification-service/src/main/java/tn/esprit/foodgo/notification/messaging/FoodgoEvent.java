package tn.esprit.foodgo.notification.messaging;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

/**
 * Un événement de l'exchange "foodgo.events", quel que soit le service qui l'envoie.
 * On ne garde que les champs utiles ; ceux qui n'existent pas dans le message restent null.
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record FoodgoEvent(
        String eventId,
        String type,           // ex. payment.completed
        Long orderId,
        String clientId,
        Long restaurantId,
        Long reclamationId,
        String courierUserId,  // id Keycloak du livreur
        String status,
        String reclamationType // ex. Plat manquant
) {}
