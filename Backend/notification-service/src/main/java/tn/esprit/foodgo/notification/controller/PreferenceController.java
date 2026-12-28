package tn.esprit.foodgo.notification.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import tn.esprit.foodgo.notification.dto.PreferencesDto;
import tn.esprit.foodgo.notification.service.PreferenceService;

@RestController
@RequestMapping("/api/notifications/me/preferences")
@RequiredArgsConstructor
public class PreferenceController {

    private final PreferenceService service;

    @GetMapping
    public PreferencesDto get(@AuthenticationPrincipal Jwt jwt) {
        return service.get(jwt.getSubject());
    }

    @PutMapping
    public PreferencesDto update(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody PreferencesDto preferences) {
        return service.update(jwt.getSubject(), jwt.getClaimAsString("preferred_username"), preferences);
    }
}
