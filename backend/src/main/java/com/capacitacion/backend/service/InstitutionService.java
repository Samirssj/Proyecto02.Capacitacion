package com.capacitacion.backend.service;

import com.capacitacion.backend.dto.Institution.*;
import com.capacitacion.backend.entity.Account;
import com.capacitacion.backend.repository.InstitutionRepo;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;
import java.util.*;
import java.time.*;

@Service
@Transactional(readOnly=true)
public class InstitutionService {
    private final InstitutionRepo repo;
    public InstitutionService(InstitutionRepo repo) { this.repo=repo; }

    public Map<String,Object> profile(Account account) {
        return repo.people(account.id).stream().findFirst().orElse(Map.of());
    }
    public List<Map<String,Object>> participants() { return repo.people(null); }
    public List<Map<String,Object>> report() { return repo.report(); }
    public List<Map<String,Object>> offerings(Account a) {
        var rows=repo.listings(a==null ? -1 : a.id,a!=null && "ADMIN".equals(a.role));
        for(var row:rows) row.put("vencido",expired(row.get("fin")));
        return rows;
    }
    private boolean expired(Object date) {
        return LocalDate.parse(date.toString()).isBefore(LocalDate.now(ZoneId.of("America/Lima")));
    }

    @Transactional
    public void register(Account account,Person person) {
        if(account.email.length()>150) throw new ResponseStatusException(BAD_REQUEST,"Correo demasiado largo");
        repo.insertPerson(account,person);
    }

    @Transactional
    public void edit(long id,Person person) {
        if(repo.editPerson(id,person)==0) throw new ResponseStatusException(NOT_FOUND);
    }

    private Map<String,Object> lock(long id) {
        return repo.lock(id).orElseThrow(()->new ResponseStatusException(NOT_FOUND));
    }

    @Transactional
    public void save(Long id,Offering course) {
        if(course.fin().isBefore(course.inicio()))
            throw new ResponseStatusException(BAD_REQUEST,"Revisa las fechas del curso");
        if(id!=null) {
            lock(id);
            if(repo.seats(id).size()>course.capacidad())
                throw new ResponseStatusException(CONFLICT,"La capacidad es menor que las inscripciones");
        }
        repo.save(id,course);
    }

    @Transactional
    public Map<String,String> enroll(long id,Account account) {
        // Both capacity edits and reservations acquire the same course lock first.
        var course=lock(id);
        if(!"DISPONIBLE".equals(course.get("estado")) || expired(course.get("fecha_fin")))
            throw new ResponseStatusException(CONFLICT,"La inscripción está cerrada");
        var person=profile(account);
        if(person.isEmpty()) throw new ResponseStatusException(CONFLICT,"Completa tu ficha de participante");
        long participant=((Number)person.get("id")).longValue();
        var seats=repo.seats(id);
        if(seats.contains(participant)) throw new ResponseStatusException(CONFLICT,"Ya tienes una inscripción");
        if(seats.size()>=((Number)course.get("capacidad")).intValue())
            throw new ResponseStatusException(CONFLICT,"No quedan vacantes");
        var code=UUID.randomUUID().toString();
        repo.book(participant,id,code);
        return Map.of("codigo",code);
    }
}
