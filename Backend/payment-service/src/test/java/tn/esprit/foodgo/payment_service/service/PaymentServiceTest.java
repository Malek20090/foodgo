package tn.esprit.foodgo.payment_service.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.access.AccessDeniedException;
import tn.esprit.foodgo.payment_service.client.OrderClient;
import tn.esprit.foodgo.payment_service.client.OrderSummary;
import tn.esprit.foodgo.payment_service.dto.CreatePaymentRequest;
import tn.esprit.foodgo.payment_service.dto.PaymentResponse;
import tn.esprit.foodgo.payment_service.entity.Payment;
import tn.esprit.foodgo.payment_service.entity.PaymentMethod;
import tn.esprit.foodgo.payment_service.entity.PaymentStatus;
import tn.esprit.foodgo.payment_service.exception.PaymentRefusedException;
import tn.esprit.foodgo.payment_service.messaging.PaymentEvent;
import tn.esprit.foodgo.payment_service.repository.PaymentRepository;

import java.math.BigDecimal;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PaymentServiceTest {

    private static final String TOKEN = "Bearer xyz";

    @Mock private PaymentRepository paymentRepository;
    @Mock private OrderClient orderClient;
    @Mock private ApplicationEventPublisher eventPublisher;

    private PaymentService paymentService;

    @BeforeEach
    void setUp() {
        paymentService = new PaymentService(paymentRepository, orderClient, eventPublisher);
    }

    private void orderIs(String status, String amount) {
        when(orderClient.getSummary(1L, TOKEN)).thenReturn(new OrderSummary(1L, "client-1", 1L, status, new BigDecimal(amount)));
    }

    private void saveReturnsWithId() {
        when(paymentRepository.save(any(Payment.class))).thenAnswer(inv -> {
            Payment p = inv.getArgument(0);
            p.setId(10L);
            return p;
        });
    }

    @Test
    @DisplayName("pay : montant lu dans order-service, statut COMPLETED, payment.completed publié")
    void pay_ok() {
        orderIs("CREATED", "35.00");
        saveReturnsWithId();

        PaymentResponse r = paymentService.pay(new CreatePaymentRequest(1L, PaymentMethod.CARD), "client-1", TOKEN);

        assertThat(r.amount()).isEqualByComparingTo("35.00");
        assertThat(r.status()).isEqualTo(PaymentStatus.COMPLETED);
        verify(eventPublisher).publishEvent(argThat((Object e) -> e instanceof PaymentEvent pe && pe.type().equals("payment.completed")));
    }

    @Test
    @DisplayName("pay : commande d'un autre client → 403, rien n'est enregistré")
    void pay_otherClient_forbidden() {
        orderIs("CREATED", "35.00");

        assertThatThrownBy(() -> paymentService.pay(new CreatePaymentRequest(1L, PaymentMethod.CARD), "client-2", TOKEN))
                .isInstanceOf(AccessDeniedException.class);
        verify(paymentRepository, never()).save(any());
    }

    @Test
    @DisplayName("pay : commande déjà payée (PAID) → 409")
    void pay_alreadyPaid_refused() {
        orderIs("PAID", "35.00");

        assertThatThrownBy(() -> paymentService.pay(new CreatePaymentRequest(1L, PaymentMethod.CARD), "client-1", TOKEN))
                .isInstanceOf(PaymentRefusedException.class);
    }

    @Test
    @DisplayName("pay : carte au-dessus du plafond → FAILED et payment.failed")
    void pay_overLimit_failed() {
        orderIs("CREATED", "650.00");
        saveReturnsWithId();

        PaymentResponse r = paymentService.pay(new CreatePaymentRequest(1L, PaymentMethod.CARD), "client-1", TOKEN);

        assertThat(r.status()).isEqualTo(PaymentStatus.FAILED);
        verify(eventPublisher).publishEvent(argThat((Object e) -> e instanceof PaymentEvent pe && pe.type().equals("payment.failed")));
    }

    @Test
    @DisplayName("refund : COMPLETED → REFUNDED")
    void refund_ok() {
        Payment p = Payment.builder().id(10L).orderId(1L).clientId("client-1").amount(BigDecimal.TEN)
                .method(PaymentMethod.CARD).status(PaymentStatus.COMPLETED).build();
        when(paymentRepository.findById(10L)).thenReturn(Optional.of(p));

        assertThat(paymentService.refund(10L).status()).isEqualTo(PaymentStatus.REFUNDED);
    }

    @Test
    @DisplayName("getById : un client ne voit pas le paiement d'un autre client")
    void getById_otherClient_forbidden() {
        Payment p = Payment.builder().id(10L).orderId(1L).clientId("client-1").amount(BigDecimal.TEN)
                .method(PaymentMethod.CARD).status(PaymentStatus.COMPLETED).build();
        when(paymentRepository.findById(10L)).thenReturn(Optional.of(p));

        assertThatThrownBy(() -> paymentService.getById(10L, "client-2")).isInstanceOf(AccessDeniedException.class);
    }
}
