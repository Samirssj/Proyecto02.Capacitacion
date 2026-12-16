package com.capacitacion.backend.service;

import java.net.URI;
import java.time.*;
import java.util.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

@Service
public class IdentityService {
    public record Result(String dni, String nombres, String apellidos) {}

    private static final int CONNECT_TIMEOUT_MS = 3000;
    private static final int READ_TIMEOUT_MS = 4000;
    private static final int MAX_CONCURRENT_ACCOUNTS = 60;
    private static final long ACCOUNT_COOLDOWN_SECONDS = 20;

    private final boolean enabledFlag;
    private final String token;
    private final URI endpoint;
    private final RestClient client;
    private final Map<Long, Instant> attempts = new HashMap<>();

    @Autowired
    public IdentityService(
        @Value("${DNI_API_ENABLED:false}") boolean enabledFlag,
        @Value("${DNI_API_URL:}") String url,
        @Value("${DNI_API_TOKEN:}") String token
    ) {
        this(enabledFlag, url, token, defaultClient());
    }

    IdentityService(boolean enabledFlag, String url, String token, RestClient client) {
        this.enabledFlag = enabledFlag;
        this.token = token == null ? "" : token.strip();
        this.endpoint = parseHttpsUri(url);
        this.client = client;
    }

    private static RestClient defaultClient() {
        var factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(CONNECT_TIMEOUT_MS);
        factory.setReadTimeout(READ_TIMEOUT_MS);
        return RestClient.builder().requestFactory(factory).build();
    }

    private static URI parseHttpsUri(String rawUrl) {
        if (rawUrl == null || rawUrl.isBlank()) {
            return null;
        }
        try {
            URI parsed = URI.create(rawUrl.strip());
            if ("https".equalsIgnoreCase(parsed.getScheme())
                && parsed.getHost() != null
                && !parsed.getHost().isBlank()
                && parsed.getUserInfo() == null) {
                return parsed;
            }
            return null;
        } catch (IllegalArgumentException ignored) {
            return null;
        }
    }

    public boolean enabled() {
        return enabledFlag && endpoint != null && !token.isBlank();
    }

    private synchronized void throttle(long accountId) {
        var now = Instant.now();
        attempts.values().removeIf(t -> t.isBefore(now));
        if (attempts.size() >= MAX_CONCURRENT_ACCOUNTS || attempts.containsKey(accountId)) {
            throw new ResponseStatusException(TOO_MANY_REQUESTS, "Espera unos segundos antes de consultar otro DNI");
        }
        attempts.put(accountId, now.plusSeconds(ACCOUNT_COOLDOWN_SECONDS));
    }

    public Result lookup(long accountId, String rawDni) {
        String dni = rawDni == null ? "" : rawDni.strip();
        if (!dni.matches("\\d{8}")) {
            throw new ResponseStatusException(BAD_REQUEST, "El DNI debe tener exactamente 8 dígitos");
        }
        if (!enabled()) {
            throw new ResponseStatusException(SERVICE_UNAVAILABLE, "La consulta automática de DNI aún no está configurada");
        }
        throttle(accountId);
        try {
            var result = client.post()
                .uri(endpoint)
                .headers(h -> h.setBearerAuth(token))
                .body(Map.of("dni", dni))
                .retrieve()
                .body(Result.class);
            if (result != null
                && dni.equals(result.dni() == null ? null : result.dni().strip())
                && result.nombres() != null
                && result.apellidos() != null) {
                String nombres = result.nombres().strip();
                String apellidos = result.apellidos().strip();
                if (!nombres.isBlank() && !apellidos.isBlank()
                    && nombres.length() <= 100 && apellidos.length() <= 150) {
                    return new Result(dni, nombres, apellidos);
                }
            }
        } catch (RestClientResponseException ex) {
            int code = ex.getStatusCode().value();
            if (code == 404) {
                throw new ResponseStatusException(NOT_FOUND, "DNI no encontrado en el proveedor autorizado");
            }
            if (code == 429) {
                throw new ResponseStatusException(TOO_MANY_REQUESTS, "Límite de consultas del proveedor alcanzado");
            }
            // Keep provider payloads, headers, tokens, and personal data out of errors and logs.
            throw new ResponseStatusException(BAD_GATEWAY, "El proveedor de identidad no respondió correctamente");
        } catch (RestClientException ignored) {
            // Keep provider details and personal data out of errors and logs.
            throw new ResponseStatusException(BAD_GATEWAY, "El proveedor de identidad no respondió correctamente");
        }
        throw new ResponseStatusException(BAD_GATEWAY, "Respuesta inválida del proveedor de identidad");
    }
}
