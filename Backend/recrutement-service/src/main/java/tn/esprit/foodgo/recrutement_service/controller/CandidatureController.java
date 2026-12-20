package tn.esprit.foodgo.recrutement_service.controller;

import tn.esprit.foodgo.recrutement_service.dto.CreateCandidatureRequest;
import tn.esprit.foodgo.recrutement_service.dto.UpdateStatusRequest;
import tn.esprit.foodgo.recrutement_service.entity.Candidature;
import tn.esprit.foodgo.recrutement_service.entity.TypeCandidature;
import tn.esprit.foodgo.recrutement_service.service.CandidatureService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/recrutement/candidatures")
public class CandidatureController {

    private final CandidatureService service;

    public CandidatureController(CandidatureService service) {
        this.service = service;
    }

    /** POST : dépôt d'une candidature (public) -> 201 */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Candidature create(@Valid @RequestBody CreateCandidatureRequest request) {
        return service.create(request);
    }

    /** GET ?type=LIVREUR|RESTAURANT : liste (ADMIN) */
    @GetMapping
    public List<Candidature> findAll(@RequestParam(required = false) TypeCandidature type) {
        return service.findAll(type);
    }

    /** GET /{id} : détail (ADMIN) */
    @GetMapping("/{id}")
    public Candidature findById(@PathVariable Long id) {
        return service.findById(id);
    }

    /** PATCH /{id}/status : ACCEPTEE ou REFUSEE (ADMIN) */
    @PatchMapping("/{id}/status")
    public Candidature updateStatus(@PathVariable Long id, @Valid @RequestBody UpdateStatusRequest request) {
        return service.updateStatus(id, request);
    }
}
