package tn.esprit.foodgo.recrutement_service.dto;

import tn.esprit.foodgo.recrutement_service.entity.TypeCandidature;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * JSON envoyé par la page « Rejoindre FoodGo » :
 * { "type": "LIVREUR" | "RESTAURANT", "fullName", "phone", "city", "details" }
 */
public record CreateCandidatureRequest(

        @NotNull(message = "Le type est obligatoire (LIVREUR ou RESTAURANT)")
        TypeCandidature type,

        @NotBlank(message = "Le nom est obligatoire")
        @Size(max = 100, message = "Le nom ne doit pas dépasser 100 caractères")
        String fullName,

        // téléphone tunisien : 8 chiffres (les espaces sont acceptés, ex. "22 123 456")
        @NotBlank(message = "Le téléphone est obligatoire")
        @Pattern(regexp = "^\\s*(\\d\\s*){8}$", message = "Le téléphone doit contenir 8 chiffres")
        String phone,

        @Size(max = 100, message = "La ville ne doit pas dépasser 100 caractères")
        String city,

        @Size(max = 1000, message = "Les détails ne doivent pas dépasser 1000 caractères")
        String details
) {
}
