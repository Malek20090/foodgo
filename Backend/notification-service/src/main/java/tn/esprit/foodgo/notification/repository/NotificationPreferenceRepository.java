package tn.esprit.foodgo.notification.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.esprit.foodgo.notification.entity.NotificationPreference;

import java.util.Optional;

public interface NotificationPreferenceRepository extends JpaRepository<NotificationPreference, String> {

    Optional<NotificationPreference> findByUsername(String username);
}
