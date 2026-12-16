package com.capacitacion.backend.controller;

import com.capacitacion.backend.dto.Institution.*;
import com.capacitacion.backend.entity.Account;
import com.capacitacion.backend.service.*;
import jakarta.validation.Valid;
import java.util.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class InstitutionApi {
    private final InstitutionService service;
    private final IdentityService identity;

    public InstitutionApi(InstitutionService service, IdentityService identity) {
        this.service = service;
        this.identity = identity;
    }

    @GetMapping("/offerings")
    List<Map<String, Object>> courses(@AuthenticationPrincipal Account a) {
        return service.offerings(a);
    }

    @GetMapping("/participant")
    Map<String, Object> profile(@AuthenticationPrincipal Account a) {
        return Map.of("person", service.profile(a), "lookup", identity.enabled());
    }

    @PostMapping("/participant")
    void register(@AuthenticationPrincipal Account a, @Valid @RequestBody Person p) {
        service.register(a, p);
    }

    @PutMapping("/participant")
    void updateOwn(@AuthenticationPrincipal Account a, @Valid @RequestBody Person p) {
        service.updateOwnProfile(a, p);
    }

    @PostMapping("/participant/dni")
    Object lookup(@AuthenticationPrincipal Account a, @Valid @RequestBody Identity input) {
        return identity.lookup(a.id, input.dni());
    }

    @PutMapping("/offerings/{id}/enrollment")
    Map<String, String> enroll(@PathVariable long id, @AuthenticationPrincipal Account a) {
        return service.enroll(id, a);
    }

    @GetMapping("/admin/participants")
    List<Map<String, Object>> people(@RequestParam(required = false) Long cursoId) {
        return service.participants(cursoId);
    }

    @PutMapping("/admin/participants/{id}")
    void edit(@PathVariable long id, @Valid @RequestBody Person p) {
        service.edit(id, p);
    }

    @PostMapping("/admin/offerings")
    void create(@Valid @RequestBody Offering c) { service.save(null, c); }

    @PutMapping("/admin/offerings/{id}")
    void update(@PathVariable long id, @Valid @RequestBody Offering c) {
        service.save(id, c);
    }

    @DeleteMapping("/admin/offerings/{id}")
    void deactivate(@PathVariable long id) {
        service.deactivateOffering(id);
    }

    @GetMapping("/admin/enrollments")
    List<Map<String, Object>> report() { return service.report(); }

    @PutMapping("/admin/enrollments/{id}/cancel")
    void cancel(@PathVariable long id) {
        service.cancelEnrollment(id);
    }
}
