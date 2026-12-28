package tn.esprit.foodgo.recrutement_service.dto;

import tn.esprit.foodgo.recrutement_service.entity.StatutCandidature;
import jakarta.validation.constraints.NotNull;

/** JSON envoyé par l'admin : { "status": "ACCEPTEE" | "REFUSEE" } */
public record UpdateStatusRequest(

        @NotNull(message = "Le statut est obligatoire (ACCEPTEE ou REFUSEE)")
        StatutCandidature status
) {
}
