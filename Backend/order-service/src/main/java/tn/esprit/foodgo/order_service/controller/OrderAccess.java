package tn.esprit.foodgo.order_service.controller;

import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.jwt.Jwt;

/** Règle commune aux controllers : un simple client est limité à ses commandes. */
final class OrderAccess {

    private OrderAccess() {
    }

    /** Le "sub" si l'appelant est un simple client, null pour restaurateur, livreur et admin. */
    static String ownerIdIfClient(Jwt jwt, Authentication auth) {
        boolean staff = auth.getAuthorities().stream().anyMatch(a -> switch (a.getAuthority()) {
            case "ROLE_ADMIN", "ROLE_RESTAURANT_OWNER", "ROLE_COURIER" -> true;
            default -> false;
        });
        return staff ? null : jwt.getSubject();
    }
}
