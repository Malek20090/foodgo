package tn.esprit.foodgo.notification.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import tn.esprit.foodgo.notification.IntegrationTest;
import tn.esprit.foodgo.notification.client.RestaurantInfo;
import tn.esprit.foodgo.notification.dto.NotificationResponse;
import tn.esprit.foodgo.notification.dto.PreferencesDto;
import tn.esprit.foodgo.notification.messaging.FoodgoEvent;

import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

/** Chaque événement crée-t-il la bonne notification, pour la bonne personne ? */
class EventNotifierTest extends IntegrationTest {

    private static final String CLIENT = "id-client1";

    @Autowired EventNotifier notifier;
    @Autowired NotificationService notifications;
    @Autowired PreferenceService preferences;

    @BeforeEach
    void restaurant() {
        when(restaurantClient.getRestaurant(1L)).thenReturn(new RestaurantInfo(1L, "Pizza Napoli", "resto1"));
    }

    private void event(String type, String clientId, Long restaurantId, String status) {
        notifier.handle(new FoodgoEvent(UUID.randomUUID().toString(), type, 5L, clientId, restaurantId, null, null, status, null));
    }

    private void created() { event("order.created", CLIENT, 1L, "CREATED"); }
    private void paid() { event("payment.completed", CLIENT, null, null); }

    private List<String> titles(String user) {
        return notifications.findMine(List.of(user), null).stream().map(NotificationResponse::title).toList();
    }

    @Test
    void commandeCreeeMaisPasPayeeNePrevientPersonne() {
        created();
        assertThat(titles(CLIENT)).isEmpty();
        assertThat(titles("resto1")).isEmpty();
    }

    @Test
    void paiementPrevientLeClientEtLeRestaurateur() {
        created();
        paid();
        assertThat(titles(CLIENT)).containsExactly("Paiement accepté");
        assertThat(titles("resto1")).containsExactly("Nouvelle commande");
        assertThat(notifications.findMine(List.of(CLIENT, "resto1"), null))
                .allSatisfy(n -> assertThat(n.targetId()).isEqualTo(5L));
    }

    @Test
    void parcoursCompletSansDoublon() {
        created();
        paid();
        for (String s : List.of("PAID", "ACCEPTED", "PREPARING", "READY")) event("order.status.changed", CLIENT, 1L, s);
        event("delivery.status.changed", null, null, "ASSIGNED");
        event("delivery.status.changed", null, null, "PICKED_UP");
        event("order.status.changed", CLIENT, 1L, "PICKED_UP");
        event("delivery.status.changed", null, null, "ON_THE_WAY");
        event("delivery.status.changed", null, null, "DELIVERED");
        event("order.status.changed", CLIENT, 1L, "DELIVERED");

        assertThat(titles(CLIENT)).containsExactly("Commande livrée", "Ta commande est en route", "Livreur trouvé",
                "Commande prête", "Commande acceptée", "Paiement accepté");
    }

    @Test
    void memeMessageDeuxFoisUneSeuleNotification() {
        FoodgoEvent e = new FoodgoEvent("evt-1", "payment.failed", 5L, CLIENT, null, null, null, null, null);
        notifier.handle(e);
        notifier.handle(e);
        assertThat(titles(CLIENT)).containsExactly("Paiement refusé");
    }

    @Test
    void annulationPrevientLeRestaurateurSeulementSiPayee() {
        created();
        event("order.cancelled", CLIENT, 1L, "CANCELLED");
        assertThat(titles(CLIENT)).containsExactly("Commande annulée");
        assertThat(titles("resto1")).isEmpty();

        created();
        paid();
        event("order.cancelled", CLIENT, 1L, "CANCELLED");
        assertThat(titles("resto1")).containsExactly("Commande annulée", "Nouvelle commande");
    }

    @Test
    void restaurantServiceEteintLeClientEstQuandMemePrevenu() {
        when(restaurantClient.getRestaurant(1L)).thenThrow(new IllegalStateException("éteint"));
        created();
        paid();
        assertThat(titles(CLIENT)).containsExactly("Paiement accepté");
        assertThat(titles("resto1")).isEmpty();
    }

    @Test
    void livraisonDUneCommandeInconnueEstIgnoree() {
        event("delivery.status.changed", null, null, "ON_THE_WAY");
        assertThat(titles(CLIENT)).isEmpty();
    }

    @Test
    void leLivreurEstPrevenuDeSaLivraisonPuisQuandElleEstPrete() {
        created();
        paid();
        notifier.handle(new FoodgoEvent("evt-3", "delivery.status.changed", 5L, null, null, null, "id-livreur1", "ASSIGNED", null));
        event("order.status.changed", CLIENT, 1L, "READY");
        event("order.cancelled", CLIENT, 1L, "CANCELLED");
        assertThat(titles("id-livreur1")).containsExactly("Livraison annulée", "Commande à récupérer", "Nouvelle livraison");
    }

    @Test
    void reclamationResoluePrevientLeClient() {
        notifier.handle(new FoodgoEvent("evt-2", "reclamation.status.changed", 5L, CLIENT, null, 3L, null, "RESOLUE", null));
        assertThat(notifications.findMine(List.of(CLIENT), null)).singleElement()
                .satisfies(n -> {
                    assertThat(n.body()).contains("n°3");
                    assertThat(n.targetId()).isEqualTo(3L);   // la réclamation, pas la commande
                });
    }

    @Test
    void nouvelleReclamationPrevientLesAdminsPasLeClient() {
        notifier.handle(new FoodgoEvent("evt-4", "reclamation.created", 5L, CLIENT, null, 3L, null, "OUVERTE", "Plat manquant"));
        assertThat(titles(CLIENT)).isEmpty();
        assertThat(notifications.findMine(List.of(NotificationService.ADMINS), null)).singleElement()
                .satisfies(n -> {
                    assertThat(n.title()).isEqualTo("Nouvelle réclamation");
                    assertThat(n.body()).isEqualTo("Plat manquant (commande #5).");
                    assertThat(n.targetId()).isEqualTo(3L);
                });
    }

    @Test
    void lesPreferencesSontRespectees() {
        preferences.update(CLIENT, "client1", new PreferencesDto(true, false, true, true));
        preferences.update("id-resto1", "resto1", new PreferencesDto(false, true, true, true));
        created();
        paid();
        event("order.status.changed", CLIENT, 1L, "ACCEPTED");
        assertThat(titles(CLIENT)).containsExactly("Commande acceptée");
        assertThat(titles("resto1")).isEmpty();
    }
}
