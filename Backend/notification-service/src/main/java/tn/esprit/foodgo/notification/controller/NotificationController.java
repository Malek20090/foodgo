package tn.esprit.foodgo.notification.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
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

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {

    // PROVISOIRE : l'utilisateur vient de cet en-tête. Étape Keycloak : il viendra du token.
    private static final String USER = "X-User-Id";

    private final NotificationService service;

    @GetMapping("/me")
    public List<NotificationResponse> mine(@RequestHeader(USER) String userId,
                                           @RequestParam(required = false) Boolean unread) {
        return service.findMine(userId, unread);
    }

    @GetMapping("/me/count")
    public CountResponse count(@RequestHeader(USER) String userId) {
        return new CountResponse(service.countUnread(userId));
    }

    @PatchMapping("/{id}/read")
    public NotificationResponse markAsRead(@RequestHeader(USER) String userId, @PathVariable Long id) {
        return service.markAsRead(id, userId);
    }

    @PatchMapping("/me/read-all")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void markAllAsRead(@RequestHeader(USER) String userId) {
        service.markAllAsRead(userId);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@RequestHeader(USER) String userId, @PathVariable Long id) {
        service.delete(id, userId);
    }

    /** Annonce à un utilisateur (sera réservé à ADMIN avec Keycloak). */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public NotificationResponse announce(@Valid @RequestBody AnnouncementRequest request) {
        return service.create(request.userId(), NotificationType.ANNONCE, request.title(), request.body());
    }
}
