package com.capacitacion.backend.service;

import com.capacitacion.backend.dto.Institution.*;
import com.capacitacion.backend.entity.Account;
import com.capacitacion.backend.repository.InstitutionRepo;
import java.time.*;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

@Service
@Transactional(readOnly = true)
public class InstitutionService {
    private static final ZoneId LIMA = ZoneId.of("America/Lima");
    private final InstitutionRepo repo;

    public InstitutionService(InstitutionRepo repo) { this.repo = repo; }

    public Map<String, Object> profile(Account account) {
        return repo.people(account.id).stream().findFirst().orElse(Map.of());
    }

    public List<Map<String, Object>> participants(Long courseId) {
        return courseId == null ? repo.people(null) : repo.peopleByCourse(courseId);
    }

    public List<Map<String, Object>> report() { return repo.report(); }

    public List<Map<String, Object>> reportParticipantsEnrolled() {
        return repo.reportParticipantsEnrolled();
    }

    public List<Map<String, Object>> reportParticipantsByCourse(Long courseId) {
        return repo.reportParticipantsByCourse(courseId);
    }

    public List<Map<String, Object>> reportEnrollmentsByDate(LocalDate desde, LocalDate hasta) {
        if (desde != null && hasta != null && hasta.isBefore(desde)) {
            throw new ResponseStatusException(BAD_REQUEST, "La fecha final no puede ser anterior a la fecha inicial");
        }
        java.sql.Timestamp from = desde == null ? null : java.sql.Timestamp.from(desde.atStartOfDay(LIMA).toInstant());
        java.sql.Timestamp toExclusive = hasta == null ? null : java.sql.Timestamp.from(hasta.plusDays(1).atStartOfDay(LIMA).toInstant());
        return repo.reportEnrollmentsByDate(from, toExclusive);
    }

    public List<Map<String, Object>> reportTopCourses() {
        var rows = new ArrayList<Map<String, Object>>();
        for (var r : repo.reportCourseMetrics(false)) {
            int capacidad = ((Number) r.get("capacidad")).intValue();
            int inscritos = ((Number) r.get("ocupadas")).intValue();
            int disponibles = Math.max(0, capacidad - inscritos);
            double pct = capacidad > 0 ? Math.round((inscritos * 1000.0) / capacidad) / 10.0 : 0.0;
            var item = new LinkedHashMap<String, Object>();
            item.put("id", r.get("id"));
            item.put("codigo", r.get("codigo"));
            item.put("nombre", r.get("nombre"));
            item.put("modalidad", r.get("modalidad"));
            item.put("estado", r.get("estado"));
            item.put("capacidad", capacidad);
            item.put("inscritos", inscritos);
            item.put("disponibles", disponibles);
            item.put("ocupacion_pct", pct);
            rows.add(item);
        }
        rows.sort(Comparator
            .<Map<String, Object>>comparingInt(r -> ((Number) r.get("inscritos")).intValue()).reversed()
            .thenComparing(r -> String.valueOf(r.get("codigo"))));
        return rows;
    }

    public List<Map<String, Object>> reportAvailableSeats() {
        var rows = new ArrayList<Map<String, Object>>();
        for (var r : repo.reportCourseMetrics(true)) {
            int capacidad = ((Number) r.get("capacidad")).intValue();
            int ocupadas = ((Number) r.get("ocupadas")).intValue();
            int disponibles = Math.max(0, capacidad - ocupadas);
            var item = new LinkedHashMap<String, Object>();
            item.put("id", r.get("id"));
            item.put("codigo", r.get("codigo"));
            item.put("nombre", r.get("nombre"));
            item.put("modalidad", r.get("modalidad"));
            item.put("inicio", r.get("inicio"));
            item.put("fin", r.get("fin"));
            item.put("horario", r.get("horario"));
            item.put("estado", r.get("estado"));
            item.put("capacidad", capacidad);
            item.put("ocupadas", ocupadas);
            item.put("disponibles", disponibles);
            rows.add(item);
        }
        rows.sort(Comparator
            .<Map<String, Object>>comparingInt(r -> ((Number) r.get("disponibles")).intValue()).reversed()
            .thenComparing(r -> String.valueOf(r.get("inicio"))));
        return rows;
    }

    public List<Map<String, Object>> offerings(Account a) {
        boolean isAdmin = a != null && "ADMIN".equals(a.role);
        var rows = repo.listings(a == null ? -1 : a.id, isAdmin);
        for (var row : rows) {
            boolean vencido = expired(row.get("fin"));
            int capacidad = ((Number) row.get("capacidad")).intValue();
            int ocupadas = ((Number) row.get("ocupadas")).intValue();
            row.put("vencido", vencido);
            row.put("disponibles", Math.max(0, capacidad - ocupadas));
        }
        return rows;
    }

    private boolean expired(Object date) {
        return date != null && LocalDate.parse(date.toString().substring(0, 10)).isBefore(LocalDate.now(LIMA));
    }

    @Transactional
    public void register(Account account, Person person) {
        if (account.email.length() > 150) {
            throw new ResponseStatusException(BAD_REQUEST, "Correo demasiado largo");
        }
        repo.insertPerson(account, person);
    }

    @Transactional
    public void updateOwnProfile(Account account, Person person) {
        if (repo.updateOwnPerson(account.id, person) == 0) {
            throw new ResponseStatusException(NOT_FOUND, "Primero debes registrar tu ficha de participante");
        }
    }

    @Transactional
    public void edit(long id, Person person) {
        if (repo.editPerson(id, person) == 0) {
            throw new ResponseStatusException(NOT_FOUND, "Participante no encontrado");
        }
    }

    private Map<String, Object> lock(long id) {
        return repo.lock(id).orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Curso no encontrado"));
    }

    @Transactional
    public void save(Long id, Offering course) {
        if (course.fin().isBefore(course.inicio())) {
            throw new ResponseStatusException(BAD_REQUEST, "La fecha de finalización no puede ser anterior al inicio");
        }
        if (id == null) {
            if ("INACTIVO".equals(course.estado())) {
                throw new ResponseStatusException(BAD_REQUEST, "No se puede crear un curso directamente como inactivo");
            }
            repo.save(null, course);
            return;
        }
        var current = lock(id);
        String currentState = String.valueOf(current.get("estado"));
        validateStateTransition(currentState, course.estado(), course.fin());
        if (repo.seats(id).size() > course.capacidad()) {
            throw new ResponseStatusException(CONFLICT, "La capacidad es menor que las inscripciones activas");
        }
        repo.save(id, course);
    }

    private void validateStateTransition(String from, String to, LocalDate fin) {
        if ("DISPONIBLE".equals(to) && fin.isBefore(LocalDate.now(LIMA))) {
            throw new ResponseStatusException(BAD_REQUEST, "Un curso con fecha vencida no puede marcarse como DISPONIBLE");
        }
        if ("INACTIVO".equals(from) && "DISPONIBLE".equals(to)) {
            throw new ResponseStatusException(CONFLICT, "Para reactivar un curso inactivo, pásalo primero a CERRADO");
        }
    }

    @Transactional
    public void deactivateOffering(long id) {
        var current = lock(id);
        if ("INACTIVO".equals(current.get("estado"))) {
            throw new ResponseStatusException(CONFLICT, "El curso ya se encuentra inactivo");
        }
        repo.deactivateCourse(id);
    }

    @Transactional
    public Map<String, String> enroll(long id, Account account) {
        // Both capacity edits, cancellations, and reservations acquire the same course row lock first.
        var course = lock(id);
        String estado = String.valueOf(course.get("estado"));
        if (!"DISPONIBLE".equals(estado) || expired(course.get("fecha_fin"))) {
            throw new ResponseStatusException(CONFLICT, "La inscripción está cerrada para este curso");
        }
        var person = profile(account);
        if (person.isEmpty()) {
            throw new ResponseStatusException(CONFLICT, "Completa tu ficha de participante");
        }
        long participant = ((Number) person.get("id")).longValue();
        var existing = repo.findEnrollment(participant, id);
        if (existing.isPresent() && "ACTIVA".equals(existing.get().get("estado"))) {
            throw new ResponseStatusException(CONFLICT, "Ya tienes una inscripción activa en este curso");
        }
        var seats = repo.seats(id);
        if (seats.size() >= ((Number) course.get("capacidad")).intValue()) {
            throw new ResponseStatusException(CONFLICT, "No quedan vacantes disponibles");
        }
        String code = UUID.randomUUID().toString();
        if (existing.isPresent() && "ANULADA".equals(existing.get().get("estado"))) {
            long enrollmentId = ((Number) existing.get().get("id")).longValue();
            repo.reactivateBooking(enrollmentId, code);
        } else {
            repo.book(participant, id, code);
        }
        return Map.of("codigo", code);
    }

    @Transactional
    public void cancelEnrollment(long enrollmentId) {
        var enrollment = repo.findEnrollmentById(enrollmentId)
            .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Inscripción no encontrada"));
        long courseId = ((Number) enrollment.get("curso_id")).longValue();
        lock(courseId);
        if (!"ACTIVA".equals(enrollment.get("estado")) || repo.cancelEnrollment(enrollmentId) == 0) {
            throw new ResponseStatusException(CONFLICT, "La inscripción ya fue anulada");
        }
    }
}
