package tn.esprit.foodgo.notification.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.foodgo.notification.dto.PreferencesDto;
import tn.esprit.foodgo.notification.entity.NotificationPreference;
import tn.esprit.foodgo.notification.entity.NotificationType;
import tn.esprit.foodgo.notification.repository.NotificationPreferenceRepository;

@Service
@RequiredArgsConstructor
@Transactional
public class PreferenceService {

    private final NotificationPreferenceRepository repository;

    @Transactional(readOnly = true)
    public PreferencesDto get(String userId) {
        return PreferencesDto.from(repository.findById(userId).orElseGet(() -> new NotificationPreference(userId)));
    }

    public PreferencesDto update(String userId, String username, PreferencesDto dto) {
        NotificationPreference p = repository.findById(userId).orElseGet(() -> new NotificationPreference(userId));
        p.setUsername(username);
        p.setCommande(dto.commande());
        p.setPaiement(dto.paiement());
        p.setLivraison(dto.livraison());
        p.setReclamation(dto.reclamation());
        return PreferencesDto.from(repository.save(p));
    }

    /** recipient : id Keycloak (client) ou login (restaurateur). */
    @Transactional(readOnly = true)
    public boolean accepts(String recipient, NotificationType type) {
        return repository.findById(recipient)
                .or(() -> repository.findByUsername(recipient))
                .map(p -> p.accepts(type))
                .orElse(true);
    }
}
