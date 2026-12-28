package tn.esprit.foodgo.restaurant.config;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.server.ResponseStatusException;
import tn.esprit.foodgo.restaurant.entity.Restaurant;

/**
 * Règle « propriétaire » : un restaurateur ne gère que SON restaurant.
 * Le propriétaire est identifié par son login Keycloak (preferred_username = ownerUsername).
 * L'ADMIN peut tout gérer.
 */
public final class OwnerCheck {

    private OwnerCheck() {
    }

    /** Login Keycloak de l'utilisateur connecté (le nom de l'authentification = preferred_username). */
    public static String currentUsername() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth != null ? auth.getName() : null;
    }

    public static boolean isAdmin() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth != null && auth.getAuthorities().stream().anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
    }

    /** 403 si l'utilisateur n'est ni ADMIN ni propriétaire du restaurant. */
    public static void assertOwner(Restaurant r) {
        if (isAdmin()) return;
        String me = currentUsername();
        if (me == null || !me.equals(r.getOwnerUsername())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Ce restaurant n'est pas le vôtre");
        }
    }
}
