package com.capacitacion.backend.security;

import java.time.Instant;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

@Component
public class AuthRateLimiter {
    private static final int MAX_ATTEMPTS = 15;
    private static final long WINDOW_SECONDS = 60;
    private static final int MAX_TRACKED_KEYS = 2000;

    private final Map<String, Deque<Instant>> buckets = new HashMap<>();

    public synchronized void check(String key) {
        Instant now = Instant.now();
        Instant cutoff = now.minusSeconds(WINDOW_SECONDS);

        if (buckets.size() >= MAX_TRACKED_KEYS) {
            buckets.entrySet().removeIf(e -> {
                e.getValue().removeIf(t -> t.isBefore(cutoff));
                return e.getValue().isEmpty();
            });
        }

        Deque<Instant> timestamps = buckets.computeIfAbsent(key, k -> new ArrayDeque<>());
        while (!timestamps.isEmpty() && timestamps.peekFirst().isBefore(cutoff)) {
            timestamps.pollFirst();
        }
        if (timestamps.size() >= MAX_ATTEMPTS) {
            throw new ResponseStatusException(
                HttpStatus.TOO_MANY_REQUESTS,
                "Demasiados intentos. Espera un minuto antes de volver a intentar."
            );
        }
        timestamps.addLast(now);
    }

    public synchronized void clear() {
        buckets.clear();
    }
}
