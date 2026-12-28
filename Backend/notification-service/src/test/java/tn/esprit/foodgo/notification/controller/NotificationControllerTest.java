package tn.esprit.foodgo.notification.controller;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import tn.esprit.foodgo.notification.IntegrationTest;
import tn.esprit.foodgo.notification.entity.NotificationType;
import tn.esprit.foodgo.notification.service.NotificationService;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Teste l'API complète avec la base H2. Voir IntegrationTest. */
class NotificationControllerTest extends IntegrationTest {

    /** Faux token : id Keycloak "id-<login>", login et rôle. Keycloak n'a pas besoin de tourner. */
    private static RequestPostProcessor user(String login, String role) {
        return jwt().jwt(j -> j.subject("id-" + login).claim("preferred_username", login))
                .authorities(new SimpleGrantedAuthority("ROLE_" + role));
    }

    @Autowired MockMvc mvc;
    @Autowired NotificationService service;

    private Long create(String user, String title) {
        return service.create(user, NotificationType.COMMANDE, title, "texte", 5L).id();
    }

    @Test
    void meRenvoieSeulementMesNotificationsLesPlusRecentesDAbord() throws Exception {
        create("client1", "Ancienne");
        create("client1", "Récente");
        create("client2", "Pas pour moi");

        mvc.perform(get("/api/notifications/me").with(user("client1", "CLIENT")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].title").value("Récente"))
                .andExpect(jsonPath("$[0].targetId").value(5))
                .andExpect(jsonPath("$[0].read").value(false))
                .andExpect(jsonPath("$[1].title").value("Ancienne"));
    }

    @Test
    void lesNotificationsDesAdminsSontReserveesAuRoleAdmin() throws Exception {
        create(NotificationService.ADMINS, "Nouvelle réclamation");

        mvc.perform(get("/api/notifications/me").with(user("admin1", "ADMIN")))
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].title").value("Nouvelle réclamation"));
        mvc.perform(get("/api/notifications/me").with(user("client1", "CLIENT")))
                .andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void marquerCommeLueChangeLeCompteurEtLeFiltre() throws Exception {
        Long id = create("client1", "A");
        create("client1", "B");

        mvc.perform(patch("/api/notifications/{id}/read", id).with(user("client1", "CLIENT")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.read").value(true));
        mvc.perform(get("/api/notifications/me/count").with(user("client1", "CLIENT")))
                .andExpect(jsonPath("$.count").value(1));
        mvc.perform(get("/api/notifications/me").param("unread", "true").with(user("client1", "CLIENT")))
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].title").value("B"));
        mvc.perform(get("/api/notifications/me").param("unread", "false").with(user("client1", "CLIENT")))
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].title").value("A"));
    }

    @Test
    void toutMarquerCommeLuNeToucheQueMoi() throws Exception {
        create("client1", "A");
        create("client1", "B");
        create("client2", "C");

        mvc.perform(patch("/api/notifications/me/read-all").with(user("client1", "CLIENT")))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/notifications/me/count").with(user("client1", "CLIENT")))
                .andExpect(jsonPath("$.count").value(0));
        mvc.perform(get("/api/notifications/me/count").with(user("client2", "CLIENT")))
                .andExpect(jsonPath("$.count").value(1));
    }

    @Test
    void supprimerMaNotification() throws Exception {
        Long id = create("client1", "A");

        mvc.perform(delete("/api/notifications/{id}", id).with(user("client1", "CLIENT")))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/notifications/me").with(user("client1", "CLIENT")))
                .andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void laNotificationDUnAutreEstIntrouvable() throws Exception {
        Long id = create("client2", "Privée");

        mvc.perform(patch("/api/notifications/{id}/read", id).with(user("client1", "CLIENT")))
                .andExpect(status().isNotFound());
        mvc.perform(delete("/api/notifications/{id}", id).with(user("client1", "CLIENT")))
                .andExpect(status().isNotFound());
    }

    @Test
    void annonceCreeeOuRefuseeSiTitreVide() throws Exception {
        mvc.perform(post("/api/notifications").with(user("admin1", "ADMIN")).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"userId\":\"client1\",\"title\":\"Promo\",\"body\":\"Livraison offerte\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.type").value("ANNONCE"));
        mvc.perform(post("/api/notifications").with(user("admin1", "ADMIN")).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"userId\":\"client1\",\"title\":\"\",\"body\":\"x\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.title").exists());
    }

    @Test
    void jeRecoisCeQuiEstEnvoyeAMonIdOuAMonLogin() throws Exception {
        create("id-client1", "Par id");
        create("client1", "Par login");

        mvc.perform(get("/api/notifications/me").with(user("client1", "CLIENT")))
                .andExpect(jsonPath("$", hasSize(2)));
    }

    @Test
    void sansToken401EtPingPublic() throws Exception {
        mvc.perform(get("/api/notifications/me")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/notifications/ping")).andExpect(status().isOk());
    }

    @Test
    void unClientNePeutPasEnvoyerDAnnonce() throws Exception {
        mvc.perform(post("/api/notifications").with(user("client1", "CLIENT")).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"userId\":\"client1\",\"title\":\"Promo\",\"body\":\"x\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void preferencesToutActiveParDefautPuisModifiables() throws Exception {
        mvc.perform(get("/api/notifications/me/preferences").with(user("client1", "CLIENT")))
                .andExpect(jsonPath("$.paiement").value(true));
        mvc.perform(put("/api/notifications/me/preferences").with(user("client1", "CLIENT"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"commande\":true,\"paiement\":false,\"livraison\":true,\"reclamation\":true}"))
                .andExpect(status().isOk());
        mvc.perform(get("/api/notifications/me/preferences").with(user("client1", "CLIENT")))
                .andExpect(jsonPath("$.paiement").value(false));
        mvc.perform(put("/api/notifications/me/preferences").with(user("client1", "CLIENT"))
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest());
    }
}
