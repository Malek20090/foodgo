package com.foodgo.review_service.web;

import com.foodgo.review_service.dto.*;
import com.foodgo.review_service.model.Review;
import com.foodgo.review_service.repository.ReviewRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/reviews")
public class ReviewController {

    private final ReviewRepository repo;

    public ReviewController(ReviewRepository repo) {
        this.repo = repo;
    }

    // TEMPORARY: the client id comes from a header until Keycloak is added (Step
    // 10)
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ReviewResponse create(@RequestHeader("X-Client-Id") String clientId,
            @Valid @RequestBody ReviewRequest req) {
        if (repo.existsByOrderId(req.orderId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A review already exists for this order");
        }
        Review r = new Review();
        r.setOrderId(req.orderId());
        r.setRestaurantId(req.restaurantId());
        r.setClientId(clientId);
        r.setRating(req.rating());
        r.setComment(req.comment());
        return ReviewResponse.from(repo.save(r));
    }

    @GetMapping("/restaurant/{restaurantId}")
    public List<ReviewResponse> byRestaurant(@PathVariable Long restaurantId) {
        return repo.findByRestaurantIdAndVisibleTrueOrderByCreatedAtDesc(restaurantId)
                .stream().map(ReviewResponse::from).toList();
    }

    @GetMapping("/restaurant/{restaurantId}/summary")
    public ReviewSummary summary(@PathVariable Long restaurantId) {
        return new ReviewSummary(restaurantId,
                repo.averageRating(restaurantId),
                repo.countByRestaurantIdAndVisibleTrue(restaurantId));
    }

    @GetMapping("/me")
    public List<ReviewResponse> mine(@RequestHeader("X-Client-Id") String clientId) {
        return repo.findByClientIdOrderByCreatedAtDesc(clientId)
                .stream().map(ReviewResponse::from).toList();
    }

    @PutMapping("/{id}")
    public ReviewResponse update(@PathVariable Long id,
            @RequestHeader("X-Client-Id") String clientId,
            @Valid @RequestBody ReviewRequest req) {
        Review r = repo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Review not found"));
        if (!r.getClientId().equals(clientId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not your review");
        }
        r.setRating(req.rating());
        r.setComment(req.comment());
        return ReviewResponse.from(repo.save(r));
    }

    @PatchMapping("/{id}/visibility")
    public ReviewResponse visibility(@PathVariable Long id, @RequestParam boolean visible) {
        Review r = repo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Review not found"));
        r.setVisible(visible);
        return ReviewResponse.from(repo.save(r));
    }
}