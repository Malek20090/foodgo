package tn.esprit.foodgo.notification.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** Événements déjà traités : si RabbitMQ renvoie le même message, on ne notifie pas deux fois. */
@Entity
@Table(name = "processed_events")
@Getter
@NoArgsConstructor
public class ProcessedEvent {

    @Id
    private String eventId;

    public ProcessedEvent(String eventId) {
        this.eventId = eventId;
    }
}
