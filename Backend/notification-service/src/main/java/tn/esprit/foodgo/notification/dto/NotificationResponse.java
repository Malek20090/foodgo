package tn.esprit.foodgo.notification.dto;

import tn.esprit.foodgo.notification.entity.Notification;
import tn.esprit.foodgo.notification.entity.NotificationType;

import java.time.Instant;

/** Ce que le front reçoit (même format que AppNotification côté Angular, plus le type et le numéro visé). */
public record NotificationResponse(
        Long id,
        NotificationType type,
        String title,
        String body,
        Long targetId,      // n° de commande ou de réclamation (selon le type)
        boolean read,
        Instant createdAt
) {
    public static NotificationResponse from(Notification n) {
        return new NotificationResponse(n.getId(), n.getType(), n.getTitle(), n.getBody(), n.getTargetId(), n.isRead(), n.getCreatedAt());
    }
}
