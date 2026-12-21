package tn.esprit.foodgo.order_service.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

/** Active les tâches planifiées (@Scheduled), ex. l'annulation des commandes non payées. */
@Configuration
@EnableScheduling
public class SchedulingConfig {
}
