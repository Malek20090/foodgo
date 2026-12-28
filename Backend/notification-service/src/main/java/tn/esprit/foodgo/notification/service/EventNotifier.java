package tn.esprit.foodgo.notification.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.foodgo.notification.client.RestaurantClient;
import tn.esprit.foodgo.notification.client.RestaurantInfo;
import tn.esprit.foodgo.notification.entity.NotificationType;
import tn.esprit.foodgo.notification.entity.OrderContext;
import tn.esprit.foodgo.notification.entity.ProcessedEvent;
import tn.esprit.foodgo.notification.messaging.FoodgoEvent;
import tn.esprit.foodgo.notification.repository.OrderContextRepository;
import tn.esprit.foodgo.notification.repository.ProcessedEventRepository;

import static tn.esprit.foodgo.notification.entity.NotificationType.COMMANDE;
import static tn.esprit.foodgo.notification.entity.NotificationType.LIVRAISON;
import static tn.esprit.foodgo.notification.entity.NotificationType.PAIEMENT;
import static tn.esprit.foodgo.notification.entity.NotificationType.RECLAMATION;

/** Transforme chaque événement en notification pour la bonne personne. */
@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class EventNotifier {

    private final NotificationService notifications;
    private final PreferenceService preferences;
    private final OrderContextRepository orders;
    private final ProcessedEventRepository processed;
    private final RestaurantClient restaurants;

    public void handle(FoodgoEvent e) {
        if (e.type() == null || alreadyProcessed(e.eventId())) {
            return;
        }
        if (e.type().equals("reclamation.created")) {
            send(e.reclamationId(), NotificationService.ADMINS, RECLAMATION, "Nouvelle réclamation",
                    e.reclamationType() + " (commande #" + e.orderId() + ").");
        } else if (e.type().equals("reclamation.status.changed")) {
            onReclamation(e);
        } else if (e.orderId() != null) {
            onOrder(e, remember(e));
        }
    }

    private void onOrder(FoodgoEvent e, OrderContext order) {
        String client = order.getClientId();
        String num = "#" + order.getOrderId();
        switch (e.type()) {
            case "payment.completed" -> {
                order.setPaid(true);
                send(order.getOrderId(), client, PAIEMENT, "Paiement accepté", "Ta commande " + num + " est payée. Le restaurant est prévenu.");
                sendToOwner(order, "Nouvelle commande", "La commande " + num + " est payée : tu peux l'accepter.");
            }
            case "payment.failed" ->
                send(order.getOrderId(), client, PAIEMENT, "Paiement refusé", "Le paiement de la commande " + num + " a échoué. Tu peux réessayer.");
            case "payment.refunded" ->
                send(order.getOrderId(), client, PAIEMENT, "Remboursement effectué", "La commande " + num + " a été remboursée.");
            case "order.cancelled" -> {
                send(order.getOrderId(), client, COMMANDE, "Commande annulée", "La commande " + num + " a été annulée.");
                if (order.isPaid()) {   // non payée : le restaurateur ne l'a jamais vue
                    sendToOwner(order, "Commande annulée", "La commande " + num + " a été annulée.");
                }
                sendToCourier(order, "Livraison annulée", "La commande " + num + " a été annulée.");
            }
            case "order.status.changed" -> onOrderStatus(e.status(), order, num);
            case "delivery.status.changed" -> onDeliveryStatus(e.status(), order, num);
            default -> { }   // order.created : on retient seulement le client et le restaurant
        }
    }

    // PAID et PICKED_UP / DELIVERED sont déjà annoncés par le paiement et la livraison ; PREPARING suit ACCEPTED
    private void onOrderStatus(String status, OrderContext order, String num) {
        String client = order.getClientId();
        switch (String.valueOf(status)) {
            case "ACCEPTED" -> send(order.getOrderId(), client, COMMANDE, "Commande acceptée", "Le restaurant prépare ta commande " + num + ".");
            case "READY" -> {
                send(order.getOrderId(), client, COMMANDE, "Commande prête", "Ta commande " + num + " attend le livreur.");
                sendToCourier(order, "Commande à récupérer", "La commande " + num + " est prête au restaurant.");
            }
            default -> { }
        }
    }

    private void onDeliveryStatus(String status, OrderContext order, String num) {
        String client = order.getClientId();
        switch (String.valueOf(status)) {
            case "ASSIGNED" -> {
                send(order.getOrderId(), client, LIVRAISON, "Livreur trouvé", "Un livreur s'occupe de ta commande " + num + ".");
                sendToCourier(order, "Nouvelle livraison", "La commande " + num + " t'est confiée.");
            }
            case "ON_THE_WAY" -> send(order.getOrderId(), client, LIVRAISON, "Ta commande est en route", "Le livreur arrive avec ta commande " + num + ".");
            case "DELIVERED" -> send(order.getOrderId(), client, LIVRAISON, "Commande livrée", "Bon appétit ! Tu peux donner ton avis sur la commande " + num + ".");
            default -> { }
        }
    }

    private void onReclamation(FoodgoEvent e) {
        String num = "n°" + e.reclamationId();
        switch (String.valueOf(e.status())) {
            case "EN_COURS" -> send(e.reclamationId(), e.clientId(), RECLAMATION, "Réclamation en cours", "Le support traite ta réclamation " + num + ".");
            case "RESOLUE" -> send(e.reclamationId(), e.clientId(), RECLAMATION, "Réclamation résolue", "Ta réclamation " + num + " est résolue.");
            case "REJETEE" -> send(e.reclamationId(), e.clientId(), RECLAMATION, "Réclamation rejetée", "Ta réclamation " + num + " a été rejetée.");
            default -> { }
        }
    }

    /** targetId : la commande ou la réclamation à ouvrir quand on clique. */
    private void send(Long targetId, String userId, NotificationType type, String title, String body) {
        if (userId == null) {
            log.warn("Destinataire inconnu, notification ignorée : {} - {}", title, body);
        } else if (preferences.accepts(userId, type)) {
            notifications.create(userId, type, title, body, targetId);
        }
    }

    /** Pas encore de livreur : personne à prévenir. */
    private void sendToCourier(OrderContext order, String title, String body) {
        if (order.getCourierUserId() != null) {
            send(order.getOrderId(), order.getCourierUserId(), LIVRAISON, title, body);
        }
    }

    /** Si restaurant-service ne répond pas, le client reste prévenu : seule cette notification manque. */
    private void sendToOwner(OrderContext order, String title, String body) {
        if (order.getRestaurantId() == null) {
            log.warn("Restaurant inconnu pour la commande {} : propriétaire non prévenu", order.getOrderId());
            return;
        }
        String owner;
        try {
            RestaurantInfo restaurant = restaurants.getRestaurant(order.getRestaurantId());
            owner = restaurant == null ? null : restaurant.ownerUsername();
        } catch (RuntimeException ex) {
            log.warn("restaurant-service injoignable : propriétaire de la commande {} non prévenu ({})",
                    order.getOrderId(), ex.getMessage());
            return;
        }
        send(order.getOrderId(), owner, COMMANDE, title, body);
    }

    private OrderContext remember(FoodgoEvent e) {
        OrderContext order = orders.findById(e.orderId()).orElseGet(() -> new OrderContext(e.orderId()));
        if (e.type().equals("order.created")) {
            order.setPaid(false);
            order.setCourierUserId(null);
        }
        if (e.courierUserId() != null) {
            order.setCourierUserId(e.courierUserId());
        }
        if (e.clientId() != null) {
            order.setClientId(e.clientId());
        }
        if (e.restaurantId() != null) {
            order.setRestaurantId(e.restaurantId());
        }
        return orders.save(order);
    }

    private boolean alreadyProcessed(String eventId) {
        if (eventId == null) {
            return false;
        }
        if (processed.existsById(eventId)) {
            log.info("Événement {} déjà traité : ignoré", eventId);
            return true;
        }
        processed.save(new ProcessedEvent(eventId));
        return false;
    }
}
