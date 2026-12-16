package com.capacitacion.backend.service;

import com.capacitacion.backend.security.AuthRateLimiter;
import java.net.URI;
import java.time.*;
import java.util.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

/**
 * Adaptador RF02 para consulta asistida de nombres y apellidos por DNI mediante
 * proveedor externo autorizado (contrato oficial ApiPeruDev: POST HTTPS Bearer).
 *
 * No existe integracion directa con RENIEC; los resultados solo asisten el
 * llenado manual de la ficha personal y no certifican identidad.
 */
@Service
public class IdentityService {
    public record Result(String dni, String nombres, String apellidos) {}

    private static final ParameterizedTypeReference<Map<String, Object>> MAP_TYPE =
        new ParameterizedTypeReference<>() {};

    private static final int CONNECT_TIMEOUT_MS = 3000;
    private static final int READ_TIMEOUT_MS = 5000;
    private static final int MAX_CONCURRENT_ACCOUNTS = 60;
    private static final long ACCOUNT_COOLDOWN_SECONDS = 20;
    private static final int MAX_HOURLY_PER_ACCOUNT = 10;

    private final boolean enabledFlag;
    private final String token;
    private final URI endpoint;
    private final RestClient client;
    private final AuthRateLimiter ipLimiter;
    private final Map<Long, Instant> cooldowns = new HashMap<>();
    private final Map<Long, Deque<Instant>> hourlyCounts = new HashMap<>();

    @Autowired
    public IdentityService(
        @Value("${DNI_API_ENABLED:false}") boolean enabledFlag,
        @Value("${DNI_API_URL:https://api.apiperu.dev/dni}") String url,
        @Value("${DNI_API_TOKEN:}") String token,
        AuthRateLimiter ipLimiter
    ) {
        this(enabledFlag, url, token, defaultClient(), ipLimiter);
    }

    IdentityService(boolean enabledFlag, String url, String token, RestClient client, AuthRateLimiter ipLimiter) {
        this.enabledFlag = enabledFlag;
        this.token = token == null ? "" : token.strip();
        this.endpoint = parseHttpsUri(url);
        this.client = client;
        this.ipLimiter = ipLimiter;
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

    private synchronized void throttleAccount(long accountId) {
        var now = Instant.now();
        cooldowns.values().removeIf(t -> t.isBefore(now));
        if (cooldowns.size() >= MAX_CONCURRENT_ACCOUNTS || cooldowns.containsKey(accountId)) {
            throw new ResponseStatusException(TOO_MANY_REQUESTS, "Espera unos segundos antes de consultar otro DNI");
        }
        var hourAgo = now.minusSeconds(3600);
        hourlyCounts.values().forEach(q -> {
            while (!q.isEmpty() && q.peekFirst().isBefore(hourAgo)) q.pollFirst();
        });
        hourlyCounts.entrySet().removeIf(e -> e.getValue().isEmpty());
        var history = hourlyCounts.computeIfAbsent(accountId, k -> new ArrayDeque<>());
        if (history.size() >= MAX_HOURLY_PER_ACCOUNT) {
            throw new ResponseStatusException(TOO_MANY_REQUESTS, "Alcanzaste el límite temporal de consultas DNI");
        }
        cooldowns.put(accountId, now.plusSeconds(ACCOUNT_COOLDOWN_SECONDS));
        history.addLast(now);
    }

    public Result lookup(long accountId, String rawDni, String clientIp) {
        String dni = rawDni == null ? "" : rawDni.strip();
        if (!dni.matches("\\d{8}")) {
            throw new ResponseStatusException(BAD_REQUEST, "El DNI debe tener exactamente 8 dígitos numéricos");
        }
        if (!enabled()) {
            throw new ResponseStatusException(
                SERVICE_UNAVAILABLE,
                "La consulta automática de DNI no está habilitada. Completa tus datos manualmente."
            );
        }
        if (ipLimiter != null && clientIp != null && !clientIp.isBlank()) {
            ipLimiter.check("dni:" + clientIp);
        }
        throttleAccount(accountId);

        Map<String, Object> root;
        try {
            root = client.post()
                .uri(endpoint)
                .accept(MediaType.APPLICATION_JSON)
                .contentType(MediaType.APPLICATION_JSON)
                .headers(h -> h.setBearerAuth(token))
                .body(Map.of("dni", dni))
                .retrieve()
                .body(MAP_TYPE);
        } catch (RestClientResponseException ex) {
            int code = ex.getStatusCode().value();
            if (code == 404) {
                throw new ResponseStatusException(NOT_FOUND, "No se encontraron datos para el DNI ingresado");
            }
            if (code == 422 || code == 400) {
                throw new ResponseStatusException(BAD_REQUEST, "El DNI ingresado no es válido para consulta");
            }
            if (code == 429) {
                throw new ResponseStatusException(TOO_MANY_REQUESTS, "Límite de consultas del proveedor alcanzado");
            }
            if (code == 401 || code == 403) {
                // Never leak token or upstream credential details to clients or logs.
                throw new ResponseStatusException(
                    SERVICE_UNAVAILABLE,
                    "Servicio de consulta DNI temporalmente no disponible. Completa tus datos manualmente."
                );
            }
            throw new ResponseStatusException(BAD_GATEWAY, "El proveedor de consulta DNI no respondió correctamente");
        } catch (ResourceAccessException ex) {
            throw new ResponseStatusException(
                BAD_GATEWAY,
                "Tiempo de espera agotado o error de conexión con el proveedor de consulta DNI"
            );
        } catch (RestClientException ex) {
            throw new ResponseStatusException(BAD_GATEWAY, "Respuesta inválida del proveedor de consulta DNI");
        }

        return parseProviderMap(dni, root);
    }

    @SuppressWarnings("unchecked")
    private Result parseProviderMap(String requestedDni, Map<String, Object> root) {
        if (root == null || root.isEmpty()) {
            throw new ResponseStatusException(BAD_GATEWAY, "Respuesta vacía del proveedor de consulta DNI");
        }

        // Contrato ApiPeruDev: { "success": true/false, "data": { "numero", "nombres", "apellido_paterno", "apellido_materno" } }
        if (root.containsKey("success") && !Boolean.TRUE.equals(root.get("success"))) {
            String errCode = stringOrEmpty(root.get("code")).toLowerCase(Locale.ROOT);
            if (errCode.contains("quota") || errCode.contains("rate")) {
                throw new ResponseStatusException(TOO_MANY_REQUESTS, "Límite de consultas del proveedor alcanzado");
            }
            if (errCode.contains("credential") || errCode.contains("token") || errCode.contains("unauth")) {
                throw new ResponseStatusException(
                    SERVICE_UNAVAILABLE,
                    "Servicio de consulta DNI temporalmente no disponible. Completa tus datos manualmente."
                );
            }
            throw new ResponseStatusException(NOT_FOUND, "No se encontraron datos para el DNI ingresado");
        }

        Map<String, Object> data = root.get("data") instanceof Map<?, ?> nested
            ? (Map<String, Object>) nested
            : root;

        String returnedDni = firstText(data, "numero", "dni");
        if (returnedDni == null || !requestedDni.equals(returnedDni.strip())) {
            throw new ResponseStatusException(BAD_GATEWAY, "La respuesta del proveedor no coincide con el DNI consultado");
        }

        String nombres = firstText(data, "nombres");
        String apellidos = extractApellidos(data);
        if (nombres == null || apellidos == null) {
            throw new ResponseStatusException(BAD_GATEWAY, "El proveedor devolvió datos incompletos");
        }
        nombres = nombres.strip();
        apellidos = apellidos.strip();
        if (nombres.isBlank() || apellidos.isBlank() || nombres.length() > 100 || apellidos.length() > 150) {
            throw new ResponseStatusException(BAD_GATEWAY, "Formato de nombres inválido en la respuesta del proveedor");
        }
        // Data minimization: return strictly dni, nombres, apellidos (discarding all other upstream fields).
        return new Result(requestedDni, nombres, apellidos);
    }

    private static String extractApellidos(Map<String, Object> map) {
        String direct = firstText(map, "apellidos");
        if (direct != null && !direct.isBlank()) {
            return direct;
        }
        String pat = firstText(map, "apellido_paterno");
        String mat = firstText(map, "apellido_materno");
        String combined = ((pat == null ? "" : pat.strip()) + " " + (mat == null ? "" : mat.strip())).strip();
        return combined.isBlank() ? null : combined;
    }

    private static String firstText(Map<String, Object> map, String... fields) {
        for (String field : fields) {
            Object raw = map.get(field);
            if (raw instanceof String s && !s.isBlank()) {
                return s;
            }
        }
        return null;
    }

    private static String stringOrEmpty(Object raw) {
        return raw instanceof String s ? s : "";
    }
}
