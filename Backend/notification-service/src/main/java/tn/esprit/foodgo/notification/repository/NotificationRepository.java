package tn.esprit.foodgo.notification.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import tn.esprit.foodgo.notification.entity.Notification;

import java.util.List;
import java.util.Optional;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    // Les plus récentes d'abord
    List<Notification> findByUserIdOrderByCreatedAtDescIdDesc(String userId);

    List<Notification> findByUserIdAndReadOrderByCreatedAtDescIdDesc(String userId, boolean read);

    long countByUserIdAndReadFalse(String userId);

    // Chercher par id ET utilisateur : on ne touche jamais à la notification d'un autre
    Optional<Notification> findByIdAndUserId(Long id, String userId);

    @Modifying
    @Query("update Notification n set n.read = true where n.userId = :userId and n.read = false")
    int markAllAsRead(String userId);
}
