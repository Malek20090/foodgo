package tn.esprit.foodgo.notification.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Ce que l'utilisateur veut recevoir. Pas de ligne = tout est activé. Les annonces arrivent toujours. */
@Entity
@Table(name = "notification_preferences")
@Getter
@Setter
@NoArgsConstructor
public class NotificationPreference {

    @Id
    private String userId;          // id Keycloak (sub)

    @Column(unique = true)
    private String username;        // login : c'est lui qui désigne un restaurateur

    private boolean commande = true;
    private boolean paiement = true;
    private boolean livraison = true;
    private boolean reclamation = true;

    public NotificationPreference(String userId) {
        this.userId = userId;
    }

    public boolean accepts(NotificationType type) {
        return switch (type) {
            case COMMANDE -> commande;
            case PAIEMENT -> paiement;
            case LIVRAISON -> livraison;
            case RECLAMATION -> reclamation;
            case ANNONCE -> true;
        };
    }
}
