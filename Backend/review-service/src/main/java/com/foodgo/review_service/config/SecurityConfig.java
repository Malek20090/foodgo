package com.foodgo.review_service.config;

import jakarta.servlet.DispatcherType;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.convert.converter.Converter;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.security.web.SecurityFilterChain;

import java.util.Collection;
import java.util.List;
import java.util.Map;

/**
 * review-service est un "resource server" : il vérifie le token JWT émis par Keycloak.
 * - Lire les avis d'un restaurant : public
 * - Écrire / modifier son avis : CLIENT
 * - Voir tous les avis, masquer un avis : ADMIN
 */
@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            .csrf(AbstractHttpConfigurer::disable)
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .headers(h -> h.frameOptions(f -> f.sameOrigin())) // console H2
            .authorizeHttpRequests(auth -> auth
                .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                .requestMatchers("/swagger-ui/**", "/swagger-ui.html", "/v3/api-docs/**",
                        "/actuator/health/**", "/actuator/info", "/h2-console/**", "/api/reviews/ping").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/reviews/restaurant/**").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/reviews").hasRole("CLIENT")
                .requestMatchers(HttpMethod.PUT, "/api/reviews/*").hasRole("CLIENT")
                .requestMatchers(HttpMethod.GET, "/api/reviews/me").hasRole("CLIENT")
                .requestMatchers(HttpMethod.GET, "/api/reviews").hasRole("ADMIN")
                .requestMatchers(HttpMethod.PATCH, "/api/reviews/*/visibility").hasRole("ADMIN")
                .anyRequest().authenticated())
            .oauth2ResourceServer(o -> o.jwt(jwt -> jwt.jwtAuthenticationConverter(keycloakConverter())));
        return http.build();
    }

    /** Transforme realm_access.roles du token Keycloak en ROLE_CLIENT, ROLE_ADMIN, ... */
    @SuppressWarnings("unchecked")
    private Converter<Jwt, AbstractAuthenticationToken> keycloakConverter() {
        return jwt -> {
            Map<String, Object> realm = jwt.getClaimAsMap("realm_access");
            Collection<String> roles = realm == null ? List.of() : (Collection<String>) realm.getOrDefault("roles", List.of());
            var authorities = roles.stream().map(r -> new SimpleGrantedAuthority("ROLE_" + r)).toList();
            return new JwtAuthenticationToken(jwt, authorities, jwt.getClaimAsString("preferred_username"));
        };
    }
}
