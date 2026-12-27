package tn.esprit.foodgo.notification.controller;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.foodgo.notification.entity.NotificationType;
import tn.esprit.foodgo.notification.service.NotificationService;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Teste l'API complète avec la base H2. Chaque test est annulé à la fin (@Transactional). */
@SpringBootTest(properties = {"spring.cloud.config.enabled=false", "eureka.client.enabled=false"})
@AutoConfigureMockMvc
@Transactional
class NotificationControllerTest {

    private static final String USER = "X-User-Id";

    @Autowired MockMvc mvc;
    @Autowired NotificationService service;

    private Long create(String user, String title) {
        return service.create(user, NotificationType.COMMANDE, title, "texte").id();
    }

    @Test
    void meRenvoieSeulementMesNotificationsLesPlusRecentesDAbord() throws Exception {
        create("client1", "Ancienne");
        create("client1", "Récente");
        create("client2", "Pas pour moi");

        mvc.perform(get("/api/notifications/me").header(USER, "client1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].title").value("Récente"))
                .andExpect(jsonPath("$[0].read").value(false))
                .andExpect(jsonPath("$[1].title").value("Ancienne"));
    }

    @Test
    void marquerCommeLueChangeLeCompteurEtLeFiltre() throws Exception {
        Long id = create("client1", "A");
        create("client1", "B");

        mvc.perform(patch("/api/notifications/{id}/read", id).header(USER, "client1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.read").value(true));
        mvc.perform(get("/api/notifications/me/count").header(USER, "client1"))
                .andExpect(jsonPath("$.count").value(1));
        mvc.perform(get("/api/notifications/me").param("unread", "true").header(USER, "client1"))
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].title").value("B"));
        mvc.perform(get("/api/notifications/me").param("unread", "false").header(USER, "client1"))
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].title").value("A"));
    }

    @Test
    void toutMarquerCommeLuNeToucheQueMoi() throws Exception {
        create("client1", "A");
        create("client1", "B");
        create("client2", "C");

        mvc.perform(patch("/api/notifications/me/read-all").header(USER, "client1"))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/notifications/me/count").header(USER, "client1"))
                .andExpect(jsonPath("$.count").value(0));
        mvc.perform(get("/api/notifications/me/count").header(USER, "client2"))
                .andExpect(jsonPath("$.count").value(1));
    }

    @Test
    void supprimerMaNotification() throws Exception {
        Long id = create("client1", "A");

        mvc.perform(delete("/api/notifications/{id}", id).header(USER, "client1"))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/notifications/me").header(USER, "client1"))
                .andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void laNotificationDUnAutreEstIntrouvable() throws Exception {
        Long id = create("client2", "Privée");

        mvc.perform(patch("/api/notifications/{id}/read", id).header(USER, "client1"))
                .andExpect(status().isNotFound());
        mvc.perform(delete("/api/notifications/{id}", id).header(USER, "client1"))
                .andExpect(status().isNotFound());
    }

    @Test
    void annonceCreeeOuRefuseeSiTitreVide() throws Exception {
        mvc.perform(post("/api/notifications").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"userId\":\"client1\",\"title\":\"Promo\",\"body\":\"Livraison offerte\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.type").value("ANNONCE"));
        mvc.perform(post("/api/notifications").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"userId\":\"client1\",\"title\":\"\",\"body\":\"x\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.title").exists());
    }
}
