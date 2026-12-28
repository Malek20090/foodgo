package tn.esprit.foodgo.notification.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.foodgo.notification.dto.NotificationResponse;
import tn.esprit.foodgo.notification.entity.Notification;
import tn.esprit.foodgo.notification.entity.NotificationType;
import tn.esprit.foodgo.notification.exception.NotificationNotFoundException;
import tn.esprit.foodgo.notification.repository.NotificationRepository;

import java.util.Collection;
import java.util.List;

/** "me" = les identifiants de l'utilisateur connecté : son id Keycloak (sub) et son login. */
@Service
@RequiredArgsConstructor
@Transactional
public class NotificationService {

    /**
     * Destinataire commun à tous les administrateurs (on ne connaît pas leurs logins).
     * Le ":" est interdit dans un login Keycloak : personne ne peut prendre ce nom.
     */
    public static final String ADMINS = "role:ADMIN";

    private final NotificationRepository repository;

    /** Crée une notification (annonce de l'admin et, à l'étape RabbitMQ, chaque événement reçu). */
    public NotificationResponse create(String userId, NotificationType type, String title, String body, Long targetId) {
        return NotificationResponse.from(repository.save(new Notification(userId, type, title, body, targetId)));
    }

    /** unread = true : non lues ; false : lues ; null : toutes. */
    @Transactional(readOnly = true)
    public List<NotificationResponse> findMine(Collection<String> me, Boolean unread) {
        List<Notification> list = unread == null
                ? repository.findByUserIdInOrderByCreatedAtDescIdDesc(me)
                : repository.findByUserIdInAndReadOrderByCreatedAtDescIdDesc(me, !unread);
        return list.stream().map(NotificationResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public long countUnread(Collection<String> me) {
        return repository.countByUserIdInAndReadFalse(me);
    }

    public NotificationResponse markAsRead(Long id, Collection<String> me) {
        Notification n = findOwned(id, me);
        n.setRead(true);
        return NotificationResponse.from(n);
    }

    public void markAllAsRead(Collection<String> me) {
        repository.markAllAsRead(me);
    }

    public void delete(Long id, Collection<String> me) {
        repository.delete(findOwned(id, me));
    }

    private Notification findOwned(Long id, Collection<String> me) {
        return repository.findByIdAndUserIdIn(id, me).orElseThrow(() -> new NotificationNotFoundException(id));
    }
}
