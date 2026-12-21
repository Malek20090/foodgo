package tn.esprit.foodgo.recrutement_service.service;

import tn.esprit.foodgo.recrutement_service.dto.CreateCandidatureRequest;
import tn.esprit.foodgo.recrutement_service.dto.UpdateStatusRequest;
import tn.esprit.foodgo.recrutement_service.entity.Candidature;
import tn.esprit.foodgo.recrutement_service.entity.StatutCandidature;
import tn.esprit.foodgo.recrutement_service.entity.TypeCandidature;
import tn.esprit.foodgo.recrutement_service.exception.CandidatureNotFoundException;
import tn.esprit.foodgo.recrutement_service.exception.InvalidStatusTransitionException;
import tn.esprit.foodgo.recrutement_service.messaging.CandidatureEvent;
import tn.esprit.foodgo.recrutement_service.repository.CandidatureRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class CandidatureService {

    private final CandidatureRepository repository;
    private final ApplicationEventPublisher events;

    public CandidatureService(CandidatureRepository repository, ApplicationEventPublisher events) {
        this.repository = repository;
        this.events = events;
    }

    /** Dépôt d'une candidature (visiteur, sans compte). */
    @Transactional
    public Candidature create(CreateCandidatureRequest request) {
        Candidature c = new Candidature();
        c.setType(request.type());
        c.setFullName(request.fullName().trim());
        c.setPhone(request.phone().replaceAll("\\s", "")); // "22 123 456" -> "22123456"
        c.setCity(request.city() == null ? null : request.city().trim());
        c.setDetails(request.details());
        c.setStatus(StatutCandidature.EN_ATTENTE);
        c.setCreatedAt(LocalDateTime.now());
        Candidature saved = repository.save(c);
        // envoyé sur RabbitMQ après l'enregistrement (voir CandidatureEventPublisher)
        events.publishEvent(CandidatureEvent.of(CandidatureEvent.CREATED, saved));
        return saved;
    }

    /** Liste pour l'admin, filtrée par type si ?type= est donné. */
    @Transactional(readOnly = true)
    public List<Candidature> findAll(TypeCandidature type) {
        return type == null
                ? repository.findAllByOrderByCreatedAtDesc()
                : repository.findByTypeOrderByCreatedAtDesc(type);
    }

    @Transactional(readOnly = true)
    public Candidature findById(Long id) {
        return repository.findById(id).orElseThrow(() -> new CandidatureNotFoundException(id));
    }

    /** Décision de l'admin : EN_ATTENTE -> ACCEPTEE ou REFUSEE (une seule fois). */
    @Transactional
    public Candidature updateStatus(Long id, UpdateStatusRequest request) {
        Candidature c = findById(id);
        StatutCandidature nouveau = request.status();

        if (nouveau == StatutCandidature.EN_ATTENTE) {
            throw new InvalidStatusTransitionException("Le nouveau statut doit être ACCEPTEE ou REFUSEE");
        }
        if (c.getStatus() != StatutCandidature.EN_ATTENTE) {
            throw new InvalidStatusTransitionException(
                    "La candidature " + id + " est déjà " + c.getStatus() + " : décision impossible");
        }
        c.setStatus(nouveau);
        Candidature saved = repository.save(c);
        // notification-service préviendra le candidat
        events.publishEvent(CandidatureEvent.of(CandidatureEvent.DECIDED, saved));
        return saved;
    }
}
