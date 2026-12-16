package com.capacitacion.backend.controller;

import com.capacitacion.backend.entity.*;
import com.capacitacion.backend.repository.*;
import com.capacitacion.backend.dto.Models.*;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import com.capacitacion.backend.service.Catalog;
import com.capacitacion.backend.security.Sessions;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class Api {
    private final AccountRepo accounts;
    private final Sessions sessions;
    private final BCryptPasswordEncoder encoder;
    private final Catalog catalog;
    private final String dummy;

    public Api(AccountRepo accounts,Sessions sessions,BCryptPasswordEncoder encoder,Catalog catalog) {
        this.accounts=accounts;
        this.sessions=sessions;
        this.encoder=encoder;
        this.catalog=catalog;
        dummy=encoder.encode(UUID.randomUUID().toString());
    }

    private User view(Account a) { return new User(a.id,a.name,a.email,a.role); }
    private String password(String value) {
        if(value.getBytes(java.nio.charset.StandardCharsets.UTF_8).length>72)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        return value;
    }

    @GetMapping("/csrf") Map<String,String> csrf(CsrfToken token) { return Map.of("token",token.getToken()); }

    @PostMapping("/register") User register(@Valid @RequestBody Signup data,HttpServletResponse res) {
        Account a=new Account();
        a.name=data.name().strip();
        a.email=data.email().toLowerCase(Locale.ROOT);
        a.role="STUDENT";
        a.passwordHash=encoder.encode(password(data.password()));
        accounts.save(a);
        sessions.cookie(res,a);
        return view(a);
    }

    @PostMapping("/login") User login(@Valid @RequestBody Login data,HttpServletResponse res) {
        var a=accounts.findByEmail(data.email().toLowerCase(Locale.ROOT)).orElse(null);
        if(!encoder.matches(password(data.password()),a==null ? dummy : a.passwordHash) || a==null)
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        sessions.cookie(res,a);
        return view(a);
    }

    @PostMapping("/logout") void logout(@AuthenticationPrincipal Account a,HttpServletResponse res) {
        a.revision++;
        accounts.save(a);
        sessions.cookie(res,null);
    }

    @GetMapping("/me") User me(@AuthenticationPrincipal Account a) { return view(a); }
    @GetMapping("/courses") List<Card> courses(@AuthenticationPrincipal Account a) { return catalog.list(a); }
    @PutMapping("/enroll/{id}") void enroll(@AuthenticationPrincipal Account a,@PathVariable long id) {
        catalog.study(a,id,null);
    }
    @PutMapping("/enroll/{id}/{lesson}") void complete(@AuthenticationPrincipal Account a,
            @PathVariable long id,@PathVariable long lesson) { catalog.study(a,id,lesson); }

    @GetMapping("/admin/users") List<User> users() { return accounts.findAll().stream().map(this::view).toList(); }
    @PutMapping("/admin/users/{id}/{role}") void role(@AuthenticationPrincipal Account actor,
            @PathVariable long id,@PathVariable String role) {
        if(actor.id==id || !Set.of("ADMIN","STUDENT").contains(role))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        var a=accounts.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        a.role=role;
        a.revision++;
        accounts.save(a);
    }
    @PostMapping("/admin/courses") Long create(@Valid @RequestBody Input data) { return catalog.save(null,data); }
    @PutMapping("/admin/courses/{id}") Long edit(@PathVariable long id,@Valid @RequestBody Input data) {
        return catalog.save(id,data);
    }
    @DeleteMapping("/admin/courses/{id}") void delete(@PathVariable long id) { catalog.archive(id); }
    @PostMapping("/admin/courses/{id}/lessons") void add(@PathVariable long id,@Valid @RequestBody Chapter data) {
        catalog.chapter(id,null,data);
    }
    @PutMapping("/admin/courses/{id}/lessons/{lesson}") void change(@PathVariable long id,
            @PathVariable long lesson,@Valid @RequestBody Chapter data) { catalog.chapter(id,lesson,data); }
}
