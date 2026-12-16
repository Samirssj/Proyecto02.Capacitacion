package com.capacitacion.backend.controller;

import com.capacitacion.backend.dto.Institution.*;
import com.capacitacion.backend.entity.Account;
import com.capacitacion.backend.service.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import jakarta.validation.Valid;
import java.util.*;

@RestController
@RequestMapping("/api")
public class InstitutionApi {
    private final InstitutionService service;
    private final IdentityService identity;
    public InstitutionApi(InstitutionService service,IdentityService identity) {
        this.service=service;
        this.identity=identity;
    }

    @GetMapping("/offerings") List<Map<String,Object>> courses(@AuthenticationPrincipal Account a) {
        return service.offerings(a);
    }
    @GetMapping("/participant") Map<String,Object> profile(@AuthenticationPrincipal Account a) {
        return Map.of("person",service.profile(a),"lookup",identity.enabled());
    }
    @PostMapping("/participant") void register(@AuthenticationPrincipal Account a,@Valid @RequestBody Person p) {
        service.register(a,p);
    }
    @PostMapping("/participant/dni") Object lookup(@AuthenticationPrincipal Account a,@Valid @RequestBody Identity input) {
        return identity.lookup(a.id,input.dni());
    }
    @PutMapping("/offerings/{id}/enrollment") Map<String,String> enroll(@PathVariable long id,@AuthenticationPrincipal Account a) {
        return service.enroll(id,a);
    }
    @GetMapping("/admin/participants") List<Map<String,Object>> people() { return service.participants(); }
    @PutMapping("/admin/participants/{id}") void edit(@PathVariable long id,@Valid @RequestBody Person p) {
        service.edit(id,p);
    }
    @PostMapping("/admin/offerings") void create(@Valid @RequestBody Offering c) { service.save(null,c); }
    @PutMapping("/admin/offerings/{id}") void update(@PathVariable long id,@Valid @RequestBody Offering c) {
        service.save(id,c);
    }
    @GetMapping("/admin/enrollments") List<Map<String,Object>> report() { return service.report(); }
}
