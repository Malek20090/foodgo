package com.foodgo.review_service.web;

import com.foodgo.review_service.client.OrderClient;
import com.foodgo.review_service.client.OrderInfo;
import com.foodgo.review_service.dto.*;
import com.foodgo.review_service.model.Review;
import com.foodgo.review_service.repository.ReviewRepository;
import feign.FeignException;
import jakarta.validation.Valid;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/reviews")
public class ReviewController {

    private final ReviewRepository repo;
    private final OrderClient orderClient;

    public ReviewController(ReviewRepository repo, OrderClient orderClient) {
        this.repo = repo;
        this.orderClient = orderClient;
    }

    /**
     * CLIENT : noter une commande. Règles :
     * - la commande doit exister et appartenir au client connecté (vérifié par order-service)
     * - elle doit être livrée (DELIVERED)
     * - un seul avis par commande
     * Le client est identifié par le token Keycloak (claim "sub"), plus par un header.
     */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ReviewResponse create(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ReviewRequest req) {
        String clientId = jwt.getSubject();
        if (repo.existsByOrderId(req.orderId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Un avis existe déjà pour cette commande");
        }
        OrderInfo order = deliveredOrderOf(req.orderId(), clientId);

        Review r = new Review();
        r.setOrderId(order.id());
        r.setRestaurantId(order.restaurantId()); // on fait confiance à order-service, pas au navigateur
        r.setClientId(clientId);
        r.setRating(req.rating());
        r.setComment(req.comment());
        return ReviewResponse.from(repo.save(r));
    }

    /** Appel synchrone order-service (OpenFeign + Eureka) avec traduction des erreurs. */
    private OrderInfo deliveredOrderOf(Long orderId, String clientId) {
        OrderInfo order;
        try {
            order = orderClient.getOrder(orderId);
        } catch (FeignException.NotFound e) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Commande " + orderId + " introuvable");
        } catch (FeignException.Forbidden e) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cette commande n'est pas la vôtre");
        } catch (FeignException e) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "order-service indisponible, réessayez plus tard");
        }
        if (!clientId.equals(order.clientId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cette commande n'est pas la vôtre");
        }
        if (!"DELIVERED".equals(order.status())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "On ne peut noter qu'une commande livrée");
        }
        return order;
    }

    /** Public : avis visibles d'un restaurant. */
    @GetMapping("/restaurant/{restaurantId}")
    public List<ReviewResponse> byRestaurant(@PathVariable Long restaurantId) {
        return repo.findByRestaurantIdAndVisibleTrueOrderByCreatedAtDesc(restaurantId)
                .stream().map(ReviewResponse::from).toList();
    }

    /** Public : note moyenne et nombre d'avis d'un restaurant. */
    @GetMapping("/restaurant/{restaurantId}/summary")
    public ReviewSummary summary(@PathVariable Long restaurantId) {
        return new ReviewSummary(restaurantId,
                repo.averageRating(restaurantId),
                repo.countByRestaurantIdAndVisibleTrue(restaurantId));
    }

    /** CLIENT : mes avis. */
    @GetMapping("/me")
    public List<ReviewResponse> mine(@AuthenticationPrincipal Jwt jwt) {
        return repo.findByClientIdOrderByCreatedAtDesc(jwt.getSubject())
                .stream().map(ReviewResponse::from).toList();
    }

    /** ADMIN : tous les avis (page « Avis clients »). */
    @GetMapping
    public List<ReviewResponse> all() {
        return repo.findAll(Sort.by(Sort.Direction.DESC, "createdAt"))
                .stream().map(ReviewResponse::from).toList();
    }

    /** CLIENT : modifier son propre avis. */
    @PutMapping("/{id}")
    public ReviewResponse update(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody ReviewRequest req) {
        Review r = repo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Avis introuvable"));
        if (!r.getClientId().equals(jwt.getSubject())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cet avis n'est pas le vôtre");
        }
        r.setRating(req.rating());
        r.setComment(req.comment());
        return ReviewResponse.from(repo.save(r));
    }

    /** ADMIN : masquer / réafficher un avis (modération). */
    @PatchMapping("/{id}/visibility")
    public ReviewResponse visibility(@PathVariable Long id, @RequestParam boolean visible) {
        Review r = repo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Avis introuvable"));
        r.setVisible(visible);
        return ReviewResponse.from(repo.save(r));
    }
}
