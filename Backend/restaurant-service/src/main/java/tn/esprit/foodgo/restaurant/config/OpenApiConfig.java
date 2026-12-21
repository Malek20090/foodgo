package tn.esprit.foodgo.restaurant.config;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;
import io.swagger.v3.oas.annotations.info.Info;
import io.swagger.v3.oas.annotations.security.OAuthFlow;
import io.swagger.v3.oas.annotations.security.OAuthFlows;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.security.SecurityScheme;
import io.swagger.v3.oas.annotations.security.SecuritySchemes;
import org.springframework.context.annotation.Configuration;

/**
 * Swagger : deux façons de s'authentifier.
 * - "bearer"   : coller un token obtenu avec scripts/get-token.ps1 (recommandé en local)
 * - "keycloak" : connexion Keycloak (fonctionne via la Gateway)
 */
@Configuration
@OpenAPIDefinition(
        info = @Info(title = "FoodGo – restaurant-service", version = "v1",
                description = "Restaurants, catégories et plats (MS1)"),
        security = {@SecurityRequirement(name = "bearer"), @SecurityRequirement(name = "keycloak")})
@SecuritySchemes({
        @SecurityScheme(
                name = "bearer",
                type = SecuritySchemeType.HTTP,
                scheme = "bearer",
                bearerFormat = "JWT"),
        @SecurityScheme(
                name = "keycloak",
                type = SecuritySchemeType.OAUTH2,
                flows = @OAuthFlows(authorizationCode = @OAuthFlow(
                        authorizationUrl = "http://localhost:8180/realms/foodgo/protocol/openid-connect/auth",
                        tokenUrl = "http://localhost:8180/realms/foodgo/protocol/openid-connect/token")))
})
public class OpenApiConfig {
}