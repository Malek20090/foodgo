package tn.esprit.foodgo.notification.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.foodgo.notification.dto.NotificationResponse;
import tn.esprit.foodgo.notification.entity.Notification;
import tn.esprit.foodgo.notification.entity.NotificationType;
import tn.esprit.foodgo.notification.exception.NotificationNotFoundException;
import tn.esprit.foodgo.notification.repository.NotificationRepository;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class NotificationService {

    private final NotificationRepository repository;

    /** Crée une notification (annonce de l'admin et, à l'étape RabbitMQ, chaque événement reçu). */
    public NotificationResponse create(String userId, NotificationType type, String title, String body) {
        return NotificationResponse.from(repository.save(new Notification(userId, type, title, body)));
    }

    /** unread = true : non lues ; false : lues ; null : toutes. */
    @Transactional(readOnly = true)
    public List<NotificationResponse> findMine(String userId, Boolean unread) {
        List<Notification> list = unread == null
                ? repository.findByUserIdOrderByCreatedAtDescIdDesc(userId)
                : repository.findByUserIdAndReadOrderByCreatedAtDescIdDesc(userId, !unread);
        return list.stream().map(NotificationResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public long countUnread(String userId) {
        return repository.countByUserIdAndReadFalse(userId);
    }

    public NotificationResponse markAsRead(Long id, String userId) {
        Notification n = findOwned(id, userId);
        n.setRead(true);
        return NotificationResponse.from(n);
    }

    public void markAllAsRead(String userId) {
        repository.markAllAsRead(userId);
    }

    public void delete(Long id, String userId) {
        repository.delete(findOwned(id, userId));
    }

    private Notification findOwned(Long id, String userId) {
        return repository.findByIdAndUserId(id, userId).orElseThrow(() -> new NotificationNotFoundException(id));
    }
}
