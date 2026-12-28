package tn.esprit.foodgo.payment_service.service;

import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.foodgo.payment_service.client.OrderClient;
import tn.esprit.foodgo.payment_service.client.OrderSummary;
import tn.esprit.foodgo.payment_service.dto.CreatePaymentRequest;
import tn.esprit.foodgo.payment_service.dto.PaymentResponse;
import tn.esprit.foodgo.payment_service.entity.Payment;
import tn.esprit.foodgo.payment_service.entity.PaymentMethod;
import tn.esprit.foodgo.payment_service.entity.PaymentStatus;
import tn.esprit.foodgo.payment_service.exception.PaymentNotFoundException;
import tn.esprit.foodgo.payment_service.exception.PaymentRefusedException;
import tn.esprit.foodgo.payment_service.messaging.PaymentEvent;
import tn.esprit.foodgo.payment_service.repository.PaymentRepository;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class PaymentService {

    /** Paiement simulé : au-dessus de ce montant, la « banque » refuse la carte (pour tester payment.failed). */
    static final BigDecimal CARD_LIMIT = new BigDecimal("500");

    private final PaymentRepository paymentRepository;
    private final OrderClient orderClient;
    private final ApplicationEventPublisher eventPublisher;

    /**
     * 1) lit la commande dans order-service (montant, client, statut)
     * 2) vérifie qu'elle appartient au client et qu'elle attend son paiement
     * 3) enregistre le paiement et publie payment.completed (ou payment.failed)
     */
    public PaymentResponse pay(CreatePaymentRequest request, String clientId, String bearerToken) {
        OrderSummary order = orderClient.getSummary(request.orderId(), bearerToken);

        if (!clientId.equals(order.clientId())) {
            throw new AccessDeniedException("Cette commande appartient à un autre client");
        }
        if (!"CREATED".equals(order.status())) {
            throw new PaymentRefusedException("La commande " + order.id() + " ne peut pas être payée (statut " + order.status() + ")");
        }
        if (paymentRepository.existsByOrderIdAndStatus(order.id(), PaymentStatus.COMPLETED)) {
            throw new PaymentRefusedException("La commande " + order.id() + " est déjà payée");
        }

        boolean refused = request.method() == PaymentMethod.CARD && order.totalAmount().compareTo(CARD_LIMIT) > 0;
        Payment payment = paymentRepository.save(Payment.builder()
                .orderId(order.id())
                .clientId(clientId)
                .amount(order.totalAmount())
                .method(request.method())
                .status(refused ? PaymentStatus.FAILED : PaymentStatus.COMPLETED)
                .failureReason(refused ? "Plafond de la carte dépassé" : null)
                .build());

        eventPublisher.publishEvent(toEvent(refused ? "payment.failed" : "payment.completed", payment));
        return PaymentResponse.from(payment);
    }

    /** ADMIN : rembourse un paiement (réclamation acceptée). */
    public PaymentResponse refund(Long id) {
        Payment payment = find(id);
        if (payment.getStatus() != PaymentStatus.COMPLETED) {
            throw new PaymentRefusedException("Seul un paiement COMPLETED peut être remboursé (statut " + payment.getStatus() + ")");
        }
        payment.setStatus(PaymentStatus.REFUNDED);
        eventPublisher.publishEvent(toEvent("payment.refunded", payment));
        return PaymentResponse.from(payment);
    }

    /** @param ownerId le "sub" si l'appelant est un client (il ne voit que ses paiements), null pour un admin */
    @Transactional(readOnly = true)
    public PaymentResponse getById(Long id, String ownerId) {
        return PaymentResponse.from(checkOwner(find(id), ownerId));
    }

    @Transactional(readOnly = true)
    public List<PaymentResponse> getByOrder(Long orderId, String ownerId) {
        return paymentRepository.findByOrderIdOrderByIdDesc(orderId).stream()
                .map(p -> checkOwner(p, ownerId))
                .map(PaymentResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<PaymentResponse> getMine(String clientId) {
        return paymentRepository.findByClientIdOrderByIdDesc(clientId).stream().map(PaymentResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public List<PaymentResponse> getAll() {
        return paymentRepository.findAll().stream().map(PaymentResponse::from).toList();
    }

    private Payment checkOwner(Payment p, String ownerId) {
        if (ownerId != null && !ownerId.equals(p.getClientId())) {
            throw new AccessDeniedException("Ce paiement appartient à un autre client");
        }
        return p;
    }

    private Payment find(Long id) {
        return paymentRepository.findById(id).orElseThrow(() -> new PaymentNotFoundException(id));
    }

    private PaymentEvent toEvent(String type, Payment p) {
        return new PaymentEvent(UUID.randomUUID(), type, p.getId(), p.getOrderId(), p.getClientId(),
                p.getAmount(), p.getMethod().name(), Instant.now());
    }
}
