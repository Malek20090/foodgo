package tn.esprit.foodgo.notification.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Annonce envoyée à un utilisateur par l'admin. */
public record AnnouncementRequest(
        @NotBlank(message = "userId est obligatoire") String userId,
        @NotBlank(message = "title est obligatoire") @Size(max = 120, message = "title : 120 caractères maximum") String title,
        @NotBlank(message = "body est obligatoire") @Size(max = 500, message = "body : 500 caractères maximum") String body
) {}
