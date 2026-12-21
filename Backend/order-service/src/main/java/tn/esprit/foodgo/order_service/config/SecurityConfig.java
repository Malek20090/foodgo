package tn.esprit.foodgo.order_service.config;

import jakarta.servlet.DispatcherType;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.convert.converter.Converter;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.security.web.SecurityFilterChain;

import java.util.Collection;
import java.util.List;
import java.util.Map;

/**
 * order-service est un "resource server" : il vérifie le token JWT émis par Keycloak.
 * Les rôles viennent de realm_access.roles (CLIENT, RESTAURANT_OWNER, COURIER, ADMIN).
 */
@Configuration
@EnableWebSecurity // nécessaire aussi pour les tests @WebMvcTest (qui ne chargent pas toute la sécurité)
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            .csrf(csrf -> csrf.disable())                      // API REST sans session ni cookie
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .headers(h -> h.frameOptions(f -> f.sameOrigin()))  // console H2
            .authorizeHttpRequests(auth -> auth
                // Suite d'une requête déjà autorisée (flux SSE, page d'erreur) : pas de 2e contrôle
                .dispatcherTypeMatchers(DispatcherType.ASYNC, DispatcherType.ERROR).permitAll()
                // Documentation, santé, console H2 : publics
                .requestMatchers("/swagger-ui/**", "/swagger-ui.html", "/v3/api-docs/**",
                        "/actuator/health/**", "/actuator/info", "/h2-console/**").permitAll()
                // Client : passer, voir et annuler ses commandes
                .requestMatchers(HttpMethod.POST, "/api/orders").hasRole("CLIENT")
                .requestMatchers(HttpMethod.GET, "/api/orders/me").hasRole("CLIENT")
                .requestMatchers(HttpMethod.PATCH, "/api/orders/*/cancel").hasAnyRole("CLIENT", "ADMIN")
                // Restaurateur / livreur : faire avancer le statut
                .requestMatchers(HttpMethod.PATCH, "/api/orders/*/status").hasAnyRole("RESTAURANT_OWNER", "COURIER", "ADMIN")
                .requestMatchers(HttpMethod.GET, "/api/orders/restaurant/**").hasAnyRole("RESTAURANT_OWNER", "ADMIN")
                // Admin : toutes les commandes, recherche par client
                .requestMatchers(HttpMethod.GET, "/api/orders", "/api/orders/client/**").hasRole("ADMIN")
                .anyRequest().authenticated())
            .oauth2ResourceServer(o -> o.jwt(jwt -> jwt.jwtAuthenticationConverter(keycloakConverter())));
        return http.build();
    }

    /** Transforme realm_access.roles du token Keycloak en ROLE_CLIENT, ROLE_ADMIN, ... */
    private Converter<Jwt, AbstractAuthenticationToken> keycloakConverter() {
        return jwt -> {
            Map<String, Object> realmAccess = jwt.getClaimAsMap("realm_access");
            @SuppressWarnings("unchecked")
            Collection<String> roles = realmAccess == null ? List.of()
                    : (Collection<String>) realmAccess.getOrDefault("roles", List.of());
            List<GrantedAuthority> authorities = roles.stream()
                    .map(r -> (GrantedAuthority) new SimpleGrantedAuthority("ROLE_" + r))
                    .toList();
            return new JwtAuthenticationToken(jwt, authorities, jwt.getClaimAsString("preferred_username"));
        };
    }
}
