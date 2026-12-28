package tn.esprit.foodgo.notification.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.esprit.foodgo.notification.entity.ProcessedEvent;

public interface ProcessedEventRepository extends JpaRepository<ProcessedEvent, String> {}
