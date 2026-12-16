package com.capacitacion.backend.exception;

import java.util.Map;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.ErrorResponse;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.server.ResponseStatusException;

@RestControllerAdvice
public class Errors {
    private static final Logger log = LoggerFactory.getLogger(Errors.class);

    @ExceptionHandler(MethodArgumentNotValidException.class)
    ResponseEntity<?> validation(MethodArgumentNotValidException e) {
        String detail = e.getBindingResult().getFieldErrors().stream()
            .map(fe -> fe.getField() + ": " + fe.getDefaultMessage())
            .distinct()
            .limit(3)
            .collect(Collectors.joining(" · "));
        return ResponseEntity.badRequest().body(Map.of(
            "status", 400,
            "error", detail.isBlank() ? "Revisa los datos ingresados" : detail
        ));
    }

    @ExceptionHandler({HttpMessageNotReadableException.class, MethodArgumentTypeMismatchException.class})
    ResponseEntity<?> unreadable(Exception e) {
        return ResponseEntity.badRequest().body(Map.of(
            "status", 400,
            "error", "Formato de datos inválido"
        ));
    }

    @ExceptionHandler(Exception.class)
    ResponseEntity<?> error(Exception e) {
        int status = e instanceof ResponseStatusException r ? r.getStatusCode().value()
            : e instanceof DataIntegrityViolationException ? 409
            : e instanceof ErrorResponse r ? r.getStatusCode().value() : 500;
        if (status == 502 || status == 503) {
            log.warn("Servicio externo no disponible ({}): {}", status, e.getClass().getSimpleName());
        } else if (status >= 500) {
            log.error("Error interno en API ({}): {}", status, e.getClass().getSimpleName());
        }
        if (e instanceof ResponseStatusException r && r.getReason() != null && status < 500) {
            return ResponseEntity.status(status).body(Map.of("status", status, "error", r.getReason()));
        }
        if (e instanceof ResponseStatusException r && r.getReason() != null && (status == 502 || status == 503)) {
            return ResponseEntity.status(status).body(Map.of("status", status, "error", r.getReason()));
        }
        String fallback = switch (status) {
            case 409 -> "Registro duplicado";
            case 401 -> "Acceso inválido";
            case 403 -> "Acceso denegado";
            case 404 -> "Recurso no encontrado";
            case 429 -> "Demasiadas solicitudes. Intenta nuevamente en unos segundos";
            case 400 -> "Revisa los datos";
            case 503 -> "Servicio no disponible temporalmente";
            default -> "No se pudo completar la operación";
        };
        return ResponseEntity.status(status).body(Map.of("status", status, "error", fallback));
    }
}
