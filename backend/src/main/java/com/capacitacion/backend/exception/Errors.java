package com.capacitacion.backend.exception;

import org.springframework.web.bind.annotation.*;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.http.*;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.web.server.ResponseStatusException;
import java.util.Map;

@RestControllerAdvice
public class Errors {
    @ExceptionHandler(Exception.class)
    ResponseEntity<?> error(Exception e) {
        int status=e instanceof ResponseStatusException r ? r.getStatusCode().value()
            : e instanceof DataIntegrityViolationException ? 409
            : e instanceof org.springframework.web.ErrorResponse r ? r.getStatusCode().value() : 500;
        if(e instanceof ResponseStatusException r && r.getReason()!=null && status<500)
            return ResponseEntity.status(status).body(Map.of("status",status,"error",r.getReason()));
        return ResponseEntity.status(status).body(Map.of("status",status,"error",
            status==409 ? "Registro duplicado" : status==401 ? "Acceso inválido" :
            status==400 ? "Revisa los datos" : "No se pudo completar la operación"));
    }
}
