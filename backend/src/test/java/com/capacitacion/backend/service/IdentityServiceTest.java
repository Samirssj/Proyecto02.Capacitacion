package com.capacitacion.backend.service;

import com.capacitacion.backend.security.AuthRateLimiter;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.*;
import static org.springframework.test.web.client.response.MockRestResponseCreators.*;

/**
 * Pruebas unitarias con proveedor simulado (MockRestServiceServer) del adaptador
 * IdentityService (RF02, contrato ApiPeruDev).
 * No representan consultas reales al proveedor externo ni a RENIEC.
 */
class IdentityServiceTest {

    @Test
    void disabledByDefaultOrInvalidConfig() {
        RestClient client = RestClient.builder().build();
        var limiter = new AuthRateLimiter();
        assertFalse(new IdentityService(false, "https://api.apiperu.dev/dni", "tok", client, limiter).enabled());
        assertFalse(new IdentityService(true, "http://api.apiperu.dev/dni", "tok", client, limiter).enabled());
        assertFalse(new IdentityService(true, "not a valid uri", "tok", client, limiter).enabled());
        assertFalse(new IdentityService(true, "https://user:pass@api.apiperu.dev/dni", "tok", client, limiter).enabled());
        assertFalse(new IdentityService(true, "https://api.apiperu.dev/dni", "   ", client, limiter).enabled());
        assertTrue(new IdentityService(true, "https://api.apiperu.dev/dni", "tok", client, limiter).enabled());
    }

    @Test
    void rejectsInvalidDniAndDisabledProvider() {
        RestClient client = RestClient.builder().build();
        var disabled = new IdentityService(false, "https://api.apiperu.dev/dni", "tok", client, new AuthRateLimiter());

        var bad = assertThrows(ResponseStatusException.class, () -> disabled.lookup(1L, "1234", "127.0.0.1"));
        assertEquals(400, bad.getStatusCode().value());

        var letters = assertThrows(ResponseStatusException.class, () -> disabled.lookup(1L, "1234567A", "127.0.0.1"));
        assertEquals(400, letters.getStatusCode().value());

        var unavailable = assertThrows(ResponseStatusException.class, () -> disabled.lookup(1L, "12345678", "127.0.0.1"));
        assertEquals(503, unavailable.getStatusCode().value());
    }

    @Test
    void parsesOfficialApiPeruDevContractAndMinimizesData() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        var service = new IdentityService(true, "https://api.apiperu.dev/dni", "secret-demo-token", builder.build(), new AuthRateLimiter());

        String apiPeruJson = """
            {
              "success": true,
              "data": {
                "numero": "44556677",
                "nombres": "  JUAN CARLOS  ",
                "apellido_paterno": "PEREZ",
                "apellido_materno": "GARCIA",
                "direccion": "NO DEBE RETORNARSE",
                "codigo_verificacion": 3
              }
            }
            """;
        server.expect(requestTo("https://api.apiperu.dev/dni"))
            .andExpect(method(HttpMethod.POST))
            .andExpect(header("Authorization", "Bearer secret-demo-token"))
            .andExpect(header("Accept", MediaType.APPLICATION_JSON_VALUE))
            .andExpect(content().json("{\"dni\":\"44556677\"}"))
            .andRespond(withSuccess(apiPeruJson, MediaType.APPLICATION_JSON));

        var result = service.lookup(100L, "44556677", "10.0.0.1");
        assertEquals("44556677", result.dni());
        assertEquals("JUAN CARLOS", result.nombres());
        assertEquals("PEREZ GARCIA", result.apellidos());
        server.verify();
    }

    @Test
    void handlesProviderErrorsInvalidJsonCredentialsAndRateLimits() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        var limiter = new AuthRateLimiter();
        var service = new IdentityService(true, "https://api.apiperu.dev/dni", "secret-token-xyz", builder.build(), limiter);

        server.expect(requestTo("https://api.apiperu.dev/dni"))
            .andRespond(withStatus(HttpStatus.NOT_FOUND));
        server.expect(requestTo("https://api.apiperu.dev/dni"))
            .andRespond(withSuccess("{\"success\":false,\"code\":\"document_not_found\",\"message\":\"No existe\"}", MediaType.APPLICATION_JSON));
        server.expect(requestTo("https://api.apiperu.dev/dni"))
            .andRespond(withStatus(HttpStatus.UNAUTHORIZED));
        server.expect(requestTo("https://api.apiperu.dev/dni"))
            .andRespond(withStatus(HttpStatus.UNPROCESSABLE_ENTITY));
        server.expect(requestTo("https://api.apiperu.dev/dni"))
            .andRespond(withStatus(HttpStatus.TOO_MANY_REQUESTS));
        server.expect(requestTo("https://api.apiperu.dev/dni"))
            .andRespond(withServerError());
        server.expect(requestTo("https://api.apiperu.dev/dni"))
            .andRespond(withSuccess("{json-roto", MediaType.APPLICATION_JSON));
        server.expect(requestTo("https://api.apiperu.dev/dni"))
            .andRespond(withSuccess("{\"success\":true,\"data\":{\"numero\":\"99999999\",\"nombres\":\"A\",\"apellido_paterno\":\"B\",\"apellido_materno\":\"C\"}}", MediaType.APPLICATION_JSON));

        // 404 HTTP
        assertEquals(404, assertThrows(ResponseStatusException.class, () -> service.lookup(10L, "12345678", "10.0.1.1")).getStatusCode().value());

        // Account cooldown throttle (429) without calling upstream
        assertEquals(429, assertThrows(ResponseStatusException.class, () -> service.lookup(10L, "12345678", "10.0.1.1")).getStatusCode().value());

        // ApiPeruDev success:false -> 404
        assertEquals(404, assertThrows(ResponseStatusException.class, () -> service.lookup(11L, "12345678", "10.0.1.2")).getStatusCode().value());

        // Upstream 401 -> 503 and NEVER leaks token
        var exAuth = assertThrows(ResponseStatusException.class, () -> service.lookup(12L, "12345678", "10.0.1.3"));
        assertEquals(503, exAuth.getStatusCode().value());
        assertFalse(String.valueOf(exAuth.getReason()).contains("secret-token-xyz"));

        // Upstream 422 -> 400
        assertEquals(400, assertThrows(ResponseStatusException.class, () -> service.lookup(13L, "12345678", "10.0.1.4")).getStatusCode().value());

        // Upstream 429 -> 429
        assertEquals(429, assertThrows(ResponseStatusException.class, () -> service.lookup(14L, "12345678", "10.0.1.5")).getStatusCode().value());

        // Upstream 500 -> 502
        assertEquals(502, assertThrows(ResponseStatusException.class, () -> service.lookup(15L, "12345678", "10.0.1.6")).getStatusCode().value());

        // Malformed JSON -> 502
        assertEquals(502, assertThrows(ResponseStatusException.class, () -> service.lookup(16L, "12345678", "10.0.1.7")).getStatusCode().value());

        // Mismatched DNI -> 502
        assertEquals(502, assertThrows(ResponseStatusException.class, () -> service.lookup(17L, "12345678", "10.0.1.8")).getStatusCode().value());

        // Per-IP rate limit (15 requests/min from same IP -> 16th fails with 429 before hitting upstream)
        for (int i = 0; i < 15; i++) {
            limiter.check("dni:10.9.9.9");
        }
        assertEquals(429, assertThrows(ResponseStatusException.class, () -> service.lookup(99L, "12345678", "10.9.9.9")).getStatusCode().value());

        server.verify();
    }
}
