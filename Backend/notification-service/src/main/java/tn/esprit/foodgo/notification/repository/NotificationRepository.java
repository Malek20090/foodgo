package tn.esprit.foodgo.notification.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import tn.esprit.foodgo.notification.entity.Notification;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    // Les plus récentes d'abord
    List<Notification> findByUserIdInOrderByCreatedAtDescIdDesc(Collection<String> userIds);

    List<Notification> findByUserIdInAndReadOrderByCreatedAtDescIdDesc(Collection<String> userIds, boolean read);

    long countByUserIdInAndReadFalse(Collection<String> userIds);

    // Chercher par id ET utilisateur : on ne touche jamais à la notification d'un autre
    Optional<Notification> findByIdAndUserIdIn(Long id, Collection<String> userIds);

    @Modifying
    @Query("update Notification n set n.read = true where n.userId in :userIds and n.read = false")
    int markAllAsRead(Collection<String> userIds);
}
