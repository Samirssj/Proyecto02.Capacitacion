package com.capacitacion.backend.controller;

import com.capacitacion.backend.dto.Institution.*;
import com.capacitacion.backend.entity.Account;
import com.capacitacion.backend.service.*;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.*;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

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
    Object lookup(
        @AuthenticationPrincipal Account a,
        @Valid @RequestBody Identity input,
        HttpServletRequest request
    ) {
        if (!service.profile(a).isEmpty()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Tu ficha de participante ya está registrada");
        }
        return identity.lookup(a.id, input.dni(), request.getRemoteAddr());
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

    @GetMapping("/admin/reports/participants-enrolled")
    List<Map<String, Object>> reportParticipantsEnrolled() {
        return service.reportParticipantsEnrolled();
    }

    @GetMapping("/admin/reports/participants-by-course")
    List<Map<String, Object>> reportParticipantsByCourse(@RequestParam(required = false) Long cursoId) {
        return service.reportParticipantsByCourse(cursoId);
    }

    @GetMapping("/admin/reports/enrollments-by-date")
    List<Map<String, Object>> reportEnrollmentsByDate(
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta
    ) {
        return service.reportEnrollmentsByDate(desde, hasta);
    }

    @GetMapping("/admin/reports/top-courses")
    List<Map<String, Object>> reportTopCourses() {
        return service.reportTopCourses();
    }

    @GetMapping("/admin/reports/available-seats")
    List<Map<String, Object>> reportAvailableSeats() {
        return service.reportAvailableSeats();
    }
}
