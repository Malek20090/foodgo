package tn.esprit.foodgo.payment_service.controller;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import tn.esprit.foodgo.payment_service.config.SecurityConfig;
import tn.esprit.foodgo.payment_service.dto.PaymentResponse;
import tn.esprit.foodgo.payment_service.entity.PaymentMethod;
import tn.esprit.foodgo.payment_service.entity.PaymentStatus;
import tn.esprit.foodgo.payment_service.exception.PaymentRefusedException;
import tn.esprit.foodgo.payment_service.service.PaymentService;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.ArgumentMatchers.startsWith;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Tests de la couche web de payment-service : sécurité Keycloak (401 / 403), validation (400), codes HTTP.
 * Le service est simulé : on teste seulement le controller + SecurityConfig + GlobalExceptionHandler.
 */
@WebMvcTest(PaymentController.class)
@Import(SecurityConfig.class)
class PaymentControllerTest {

    private static final String PAY_ORDER_1 = "{ \"orderId\": 1, \"method\": \"CARD\" }";

    @Autowired
    private MockMvc mvc;

    @MockitoBean
    private PaymentService paymentService;

    private static RequestPostProcessor user(String sub, String role) {
        return jwt().jwt(j -> j.subject(sub)).authorities(new SimpleGrantedAuthority("ROLE_" + role));
    }

    private static PaymentResponse payment(PaymentStatus status) {
        return new PaymentResponse(10L, 1L, "client-1", new BigDecimal("35.00"), PaymentMethod.CARD, status, null, LocalDateTime.now());
    }

    @Test
    @DisplayName("POST /api/payments sans token → 401")
    void pay_withoutToken_401() throws Exception {
        mvc.perform(post("/api/payments").contentType(MediaType.APPLICATION_JSON).content(PAY_ORDER_1))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("POST /api/payments par un restaurateur → 403")
    void pay_asRestaurant_403() throws Exception {
        mvc.perform(post("/api/payments").with(user("resto-1", "RESTAURANT_OWNER"))
                        .contentType(MediaType.APPLICATION_JSON).content(PAY_ORDER_1))
                .andExpect(status().isForbidden());
        verify(paymentService, never()).pay(any(), any(), any());
    }

    @Test
    @DisplayName("POST /api/payments par un client → 201, clientId et token transmis au service")
    void pay_asClient_201() throws Exception {
        when(paymentService.pay(any(), eq("client-1"), startsWith("Bearer "))).thenReturn(payment(PaymentStatus.COMPLETED));

        mvc.perform(post("/api/payments").with(user("client-1", "CLIENT"))
                        .contentType(MediaType.APPLICATION_JSON).content(PAY_ORDER_1))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("COMPLETED"))
                .andExpect(jsonPath("$.amount").value(35.00));
    }

    @Test
    @DisplayName("POST /api/payments sans moyen de paiement → 400 (validation)")
    void pay_withoutMethod_400() throws Exception {
        mvc.perform(post("/api/payments").with(user("client-1", "CLIENT"))
                        .contentType(MediaType.APPLICATION_JSON).content("{ \"orderId\": 1 }"))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("POST /api/payments sur une commande déjà payée → 409 (ProblemDetail)")
    void pay_alreadyPaid_409() throws Exception {
        when(paymentService.pay(any(), eq("client-1"), any()))
                .thenThrow(new PaymentRefusedException("La commande 1 est déjà payée"));

        mvc.perform(post("/api/payments").with(user("client-1", "CLIENT"))
                        .contentType(MediaType.APPLICATION_JSON).content(PAY_ORDER_1))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("La commande 1 est déjà payée"));
    }

    @Test
    @DisplayName("GET /api/payments (tous) : 403 pour un client, 200 pour l'admin")
    void getAll_adminOnly() throws Exception {
        mvc.perform(get("/api/payments").with(user("client-1", "CLIENT"))).andExpect(status().isForbidden());

        when(paymentService.getAll()).thenReturn(List.of(payment(PaymentStatus.COMPLETED)));
        mvc.perform(get("/api/payments").with(user("admin-1", "ADMIN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    @DisplayName("GET /api/payments/{id} : le client reçoit son sub (filtre), l'admin null ; autre client → 403")
    void getById_ownerRule() throws Exception {
        when(paymentService.getById(eq(10L), eq("client-1"))).thenReturn(payment(PaymentStatus.COMPLETED));
        mvc.perform(get("/api/payments/10").with(user("client-1", "CLIENT"))).andExpect(status().isOk());

        when(paymentService.getById(eq(10L), isNull())).thenReturn(payment(PaymentStatus.COMPLETED));
        mvc.perform(get("/api/payments/10").with(user("admin-1", "ADMIN"))).andExpect(status().isOk());

        when(paymentService.getById(eq(10L), eq("client-2")))
                .thenThrow(new AccessDeniedException("Ce paiement appartient à un autre client"));
        mvc.perform(get("/api/payments/10").with(user("client-2", "CLIENT"))).andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("POST /api/payments/{id}/refund : 403 pour un client, 200 pour l'admin")
    void refund_adminOnly() throws Exception {
        mvc.perform(post("/api/payments/10/refund").with(user("client-1", "CLIENT"))).andExpect(status().isForbidden());

        when(paymentService.refund(10L)).thenReturn(payment(PaymentStatus.REFUNDED));
        mvc.perform(post("/api/payments/10/refund").with(user("admin-1", "ADMIN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("REFUNDED"));
    }
}
