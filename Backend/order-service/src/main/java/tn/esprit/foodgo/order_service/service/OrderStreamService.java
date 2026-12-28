package tn.esprit.foodgo.order_service.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import tn.esprit.foodgo.order_service.messaging.OrderEvent;

import java.io.IOException;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;

/**
 * Suivi en temps réel (Server-Sent Events) : le navigateur garde une connexion ouverte
 * sur /api/orders/{id}/stream, et on lui pousse chaque changement de statut dès qu'il est enregistré.
 */
@Slf4j
@Service
public class OrderStreamService {

    /** 30 min : ensuite le navigateur se reconnecte tout seul. */
    private static final long TIMEOUT_MS = 30 * 60 * 1000L;

    private final Map<Long, List<SseEmitter>> emitters = new ConcurrentHashMap<>();

    public SseEmitter subscribe(Long orderId) {
        SseEmitter emitter = new SseEmitter(TIMEOUT_MS);
        emitters.computeIfAbsent(orderId, k -> new CopyOnWriteArrayList<>()).add(emitter);
        Runnable remove = () -> remove(orderId, emitter);
        emitter.onCompletion(remove);
        emitter.onTimeout(remove);
        emitter.onError(e -> remove.run());
        send(orderId, emitter, SseEmitter.event().name("connected").data("ok"));
        return emitter;
    }

    /** Après le commit : la commande est bien enregistrée, on prévient les navigateurs abonnés. */
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onOrderEvent(OrderEvent event) {
        List<SseEmitter> list = emitters.get(event.orderId());
        if (list == null) {
            return;
        }
        StatusUpdate update = new StatusUpdate(event.orderId(), event.status().name(), event.occurredAt());
        for (SseEmitter emitter : list) {
            send(event.orderId(), emitter, SseEmitter.event().name("status").data(update));
        }
    }

    /** Un « ping » toutes les 25 s pour que les proxys ne coupent pas une connexion silencieuse. */
    @Scheduled(fixedRate = 25000)
    public void heartbeat() {
        emitters.forEach((orderId, list) ->
                list.forEach(emitter -> send(orderId, emitter, SseEmitter.event().comment("ping"))));
    }

    private void send(Long orderId, SseEmitter emitter, SseEmitter.SseEventBuilder event) {
        try {
            emitter.send(event);
        } catch (IOException | IllegalStateException e) {
            remove(orderId, emitter); // navigateur fermé
        }
    }

    private void remove(Long orderId, SseEmitter emitter) {
        List<SseEmitter> list = emitters.get(orderId);
        if (list != null) {
            list.remove(emitter);
            if (list.isEmpty()) {
                emitters.remove(orderId);
            }
        }
    }

    /** Ce qui est envoyé au navigateur à chaque changement. */
    public record StatusUpdate(Long orderId, String status, Instant occurredAt) {}
}
