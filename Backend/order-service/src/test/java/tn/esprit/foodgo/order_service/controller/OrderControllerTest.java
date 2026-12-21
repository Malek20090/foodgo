package tn.esprit.foodgo.order_service.controller;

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
import tn.esprit.foodgo.order_service.config.SecurityConfig;
import tn.esprit.foodgo.order_service.dto.OrderResponse;
import tn.esprit.foodgo.order_service.entity.OrderStatus;
import tn.esprit.foodgo.order_service.service.OrderService;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Tests de la couche web : sécurité Keycloak (401 / 403), validation (400) et codes HTTP.
 * Le service est simulé (@MockitoBean) : on teste seulement le controller + SecurityConfig.
 * jwt() fabrique un faux token : pas besoin que Keycloak tourne.
 */
@WebMvcTest(OrderController.class)
@Import(SecurityConfig.class)
class OrderControllerTest {

    private static final String VALID_ORDER = """
            { "restaurantId": 1, "deliveryAddress": "Ariana", "items": [ { "dishId": 13, "quantity": 2 } ] }
            """;

    @Autowired
    private MockMvc mvc;

    @MockitoBean
    private OrderService orderService;

    @MockitoBean
    private RestaurantOwnership restaurantOwnership;

    /** Un utilisateur connecté avec un rôle Keycloak (sub = identifiant de l'utilisateur). */
    private static RequestPostProcessor user(String sub, String role) {
        return jwt().jwt(j -> j.subject(sub)).authorities(new SimpleGrantedAuthority("ROLE_" + role));
    }

    private static OrderResponse order(String clientId) {
        return new OrderResponse(1L, clientId, 1L, OrderStatus.CREATED, "Ariana", new BigDecimal("35.00"),
                LocalDateTime.now(), LocalDateTime.now(), List.of());
    }

    @Test
    @DisplayName("POST /api/orders sans token → 401")
    void create_withoutToken_401() throws Exception {
        mvc.perform(post("/api/orders").contentType(MediaType.APPLICATION_JSON).content(VALID_ORDER))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("POST /api/orders par un restaurateur → 403")
    void create_asRestaurant_403() throws Exception {
        mvc.perform(post("/api/orders").with(user("resto-1", "RESTAURANT_OWNER"))
                        .contentType(MediaType.APPLICATION_JSON).content(VALID_ORDER))
                .andExpect(status().isForbidden());
        verify(orderService, never()).create(any(), any());
    }

    @Test
    @DisplayName("POST /api/orders par un client → 201, le clientId vient du token")
    void create_asClient_201() throws Exception {
        when(orderService.create(any(), eq("client-1"))).thenReturn(order("client-1"));

        mvc.perform(post("/api/orders").with(user("client-1", "CLIENT"))
                        .contentType(MediaType.APPLICATION_JSON).content(VALID_ORDER))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.clientId").value("client-1"))
                .andExpect(jsonPath("$.status").value("CREATED"));
    }

    @Test
    @DisplayName("POST /api/orders sans plats → 400 (validation)")
    void create_withoutItems_400() throws Exception {
        mvc.perform(post("/api/orders").with(user("client-1", "CLIENT"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{ \"restaurantId\": 1, \"deliveryAddress\": \"Ariana\", \"items\": [] }"))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("GET /api/orders (toutes les commandes) : 403 pour un client, 200 pour l'admin")
    void getAll_adminOnly() throws Exception {
        mvc.perform(get("/api/orders").with(user("client-1", "CLIENT"))).andExpect(status().isForbidden());

        when(orderService.getAll()).thenReturn(List.of(order("client-1")));
        mvc.perform(get("/api/orders").with(user("admin-1", "ADMIN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    @DisplayName("GET /api/orders/{id} : un client est limité à ses commandes, l'admin voit tout")
    void getById_ownerRule() throws Exception {
        when(orderService.getById(eq(1L), eq("client-1"))).thenReturn(order("client-1"));
        mvc.perform(get("/api/orders/1").with(user("client-1", "CLIENT"))).andExpect(status().isOk());

        when(orderService.getById(eq(1L), isNull())).thenReturn(order("client-1"));
        mvc.perform(get("/api/orders/1").with(user("admin-1", "ADMIN"))).andExpect(status().isOk());
        verify(orderService).getById(eq(1L), isNull());
    }

    @Test
    @DisplayName("GET /api/orders/{id} d'un autre client → 403 (ProblemDetail)")
    void getById_otherClient_403() throws Exception {
        when(orderService.getById(eq(1L), eq("client-2")))
                .thenThrow(new AccessDeniedException("Cette commande appartient à un autre client"));

        mvc.perform(get("/api/orders/1").with(user("client-2", "CLIENT")))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.detail").value("Cette commande appartient à un autre client"));
    }

    @Test
    @DisplayName("PATCH /api/orders/{id}/status par un client → 403")
    void updateStatus_asClient_403() throws Exception {
        mvc.perform(patch("/api/orders/1/status").with(user("client-1", "CLIENT"))
                        .contentType(MediaType.APPLICATION_JSON).content("{ \"status\": \"ACCEPTED\" }"))
                .andExpect(status().isForbidden());
        verify(orderService, never()).updateStatus(any(), any());
    }

    @Test
    @DisplayName("GET /api/orders/restaurant/{id} par le restaurateur d'un AUTRE restaurant → 403")
    void byRestaurant_notOwner_403() throws Exception {
        doThrow(new AccessDeniedException("pas votre restaurant"))
                .when(restaurantOwnership).check(eq(2L), any());

        mvc.perform(get("/api/orders/restaurant/2").with(user("resto-1", "RESTAURANT_OWNER")))
                .andExpect(status().isForbidden());
        verify(orderService, never()).getByRestaurant(any());
    }
}
