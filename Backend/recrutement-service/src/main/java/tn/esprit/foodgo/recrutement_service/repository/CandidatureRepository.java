package tn.esprit.foodgo.recrutement_service.repository;

import tn.esprit.foodgo.recrutement_service.entity.Candidature;
import tn.esprit.foodgo.recrutement_service.entity.TypeCandidature;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CandidatureRepository extends JpaRepository<Candidature, Long> {

    List<Candidature> findAllByOrderByCreatedAtDesc();

    List<Candidature> findByTypeOrderByCreatedAtDesc(TypeCandidature type);
}
