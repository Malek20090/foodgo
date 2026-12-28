package tn.esprit.foodgo.notification.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import tn.esprit.foodgo.notification.dto.AnnouncementRequest;
import tn.esprit.foodgo.notification.dto.CountResponse;
import tn.esprit.foodgo.notification.dto.NotificationResponse;
import tn.esprit.foodgo.notification.entity.NotificationType;
import tn.esprit.foodgo.notification.service.NotificationService;

import java.util.List;
import java.util.Objects;
import java.util.stream.Stream;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService service;

    @GetMapping("/me")
    public List<NotificationResponse> mine(JwtAuthenticationToken auth,
                                           @RequestParam(required = false) Boolean unread) {
        return service.findMine(me(auth), unread);
    }

    @GetMapping("/me/count")
    public CountResponse count(JwtAuthenticationToken auth) {
        return new CountResponse(service.countUnread(me(auth)));
    }

    @PatchMapping("/{id}/read")
    public NotificationResponse markAsRead(JwtAuthenticationToken auth, @PathVariable Long id) {
        return service.markAsRead(id, me(auth));
    }

    @PatchMapping("/me/read-all")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void markAllAsRead(JwtAuthenticationToken auth) {
        service.markAllAsRead(me(auth));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(JwtAuthenticationToken auth, @PathVariable Long id) {
        service.delete(id, me(auth));
    }

    /** Annonce à un utilisateur (login ou id Keycloak). ADMIN seulement : voir SecurityConfig. */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public NotificationResponse announce(@Valid @RequestBody AnnouncementRequest request) {
        return service.create(request.userId(), NotificationType.ANNONCE, request.title(), request.body(), null);
    }

    /**
     * Identifiants de l'utilisateur connecté, lus dans son token :
     * les événements désignent un client par son id (sub) et un restaurateur par son login ;
     * un administrateur reçoit aussi les notifications communes aux admins.
     */
    private static List<String> me(JwtAuthenticationToken auth) {
        Jwt jwt = auth.getToken();
        boolean admin = AuthorityUtils.authorityListToSet(auth.getAuthorities()).contains("ROLE_ADMIN");
        return Stream.of(jwt.getSubject(), jwt.getClaimAsString("preferred_username"),
                        admin ? NotificationService.ADMINS : null)
                .filter(Objects::nonNull)
                .toList();
    }
}
