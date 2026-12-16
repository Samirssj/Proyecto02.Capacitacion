package com.capacitacion.backend.service;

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
 * Pruebas unitarias de contrato del adaptador IdentityService (RF02).
 * Verifican validacion HTTPS, bandera DNI_API_ENABLED, throttling y mapeo 404/429/502/503
 * sin simular datos reales de RENIEC ni conectarse a proveedores externos.
 */
class IdentityServiceTest {

    @Test
    void disabledByDefaultOrInvalidConfig() {
        RestClient client = RestClient.builder().build();
        assertFalse(new IdentityService(false, "https://provider.example.test/dni", "tok", client).enabled());
        assertFalse(new IdentityService(true, "http://provider.example.test/dni", "tok", client).enabled());
        assertFalse(new IdentityService(true, "not a valid uri", "tok", client).enabled());
        assertFalse(new IdentityService(true, "https://user:pass@provider.example.test/dni", "tok", client).enabled());
        assertFalse(new IdentityService(true, "https://provider.example.test/dni", "   ", client).enabled());
        assertTrue(new IdentityService(true, "https://provider.example.test/dni", "tok", client).enabled());
    }

    @Test
    void rejectsInvalidDniAndDisabledProvider() {
        RestClient client = RestClient.builder().build();
        var disabled = new IdentityService(false, "https://provider.example.test/dni", "tok", client);

        var bad = assertThrows(ResponseStatusException.class, () -> disabled.lookup(1L, "1234"));
        assertEquals(400, bad.getStatusCode().value());

        var unavailable = assertThrows(ResponseStatusException.class, () -> disabled.lookup(1L, "12345678"));
        assertEquals(503, unavailable.getStatusCode().value());
    }

    @Test
    void mapsUpstreamErrorsAndEnforcesAccountThrottle() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        var service = new IdentityService(true, "https://provider.example.test/dni", "test-token", builder.build());

        server.expect(requestTo("https://provider.example.test/dni"))
            .andExpect(method(HttpMethod.POST))
            .andExpect(header("Authorization", "Bearer test-token"))
            .andRespond(withStatus(HttpStatus.NOT_FOUND));
        server.expect(requestTo("https://provider.example.test/dni"))
            .andRespond(withStatus(HttpStatus.TOO_MANY_REQUESTS));
        server.expect(requestTo("https://provider.example.test/dni"))
            .andRespond(withServerError());
        server.expect(requestTo("https://provider.example.test/dni"))
            .andRespond(withSuccess("{\"dni\":\"99999999\",\"nombres\":\"A\",\"apellidos\":\"B\"}", MediaType.APPLICATION_JSON));
        server.expect(requestTo("https://provider.example.test/dni"))
            .andRespond(withSuccess("{\"dni\":\"12345678\",\"nombres\":\"  Ana  \",\"apellidos\":\"  Lopez  \"}", MediaType.APPLICATION_JSON));

        var ex404 = assertThrows(ResponseStatusException.class, () -> service.lookup(10L, "12345678"));
        assertEquals(404, ex404.getStatusCode().value());

        // Immediate repeat by same account must be throttled locally (429) without calling upstream
        var throttled = assertThrows(ResponseStatusException.class, () -> service.lookup(10L, "12345678"));
        assertEquals(429, throttled.getStatusCode().value());

        var ex429 = assertThrows(ResponseStatusException.class, () -> service.lookup(11L, "12345678"));
        assertEquals(429, ex429.getStatusCode().value());

        var ex502 = assertThrows(ResponseStatusException.class, () -> service.lookup(12L, "12345678"));
        assertEquals(502, ex502.getStatusCode().value());

        // Mismatched DNI in provider response must be rejected as 502
        var mismatch = assertThrows(ResponseStatusException.class, () -> service.lookup(13L, "12345678"));
        assertEquals(502, mismatch.getStatusCode().value());

        // Valid minimal response contract
        var ok = service.lookup(14L, "12345678");
        assertEquals("12345678", ok.dni());
        assertEquals("Ana", ok.nombres());
        assertEquals("Lopez", ok.apellidos());

        server.verify();
    }
}
