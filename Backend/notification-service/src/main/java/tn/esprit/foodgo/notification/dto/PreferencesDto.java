package tn.esprit.foodgo.notification.dto;

import jakarta.validation.constraints.NotNull;
import tn.esprit.foodgo.notification.entity.NotificationPreference;

/** true = je veux recevoir ces notifications. */
public record PreferencesDto(
        @NotNull(message = "commande est obligatoire") Boolean commande,
        @NotNull(message = "paiement est obligatoire") Boolean paiement,
        @NotNull(message = "livraison est obligatoire") Boolean livraison,
        @NotNull(message = "reclamation est obligatoire") Boolean reclamation
) {
    public static PreferencesDto from(NotificationPreference p) {
        return new PreferencesDto(p.isCommande(), p.isPaiement(), p.isLivraison(), p.isReclamation());
    }
}
