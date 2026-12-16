package com.capacitacion.backend.repository;

import com.capacitacion.backend.dto.Institution.*;
import com.capacitacion.backend.entity.Account;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class InstitutionRepo {
    private final JdbcTemplate db;

    public InstitutionRepo(JdbcTemplate db) { this.db = db; }

    private static String clean(String value) {
        if (value == null) return null;
        String trimmed = value.strip();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private static final String PEOPLE = """
        SELECT p.id, p.dni, p.nombres, p.apellidos, p.correo, p.celular,
               p.institucion, p.profesion, p.fecha_nacimiento AS nacimiento,
               COALESCE(e.activas, 0) AS inscripciones_activas,
               COALESCE(e.anuladas, 0) AS inscripciones_anuladas
        FROM participante p
        LEFT JOIN (
            SELECT participante_id,
                   SUM(CASE WHEN estado = 'ACTIVA' THEN 1 ELSE 0 END) AS activas,
                   SUM(CASE WHEN estado = 'ANULADA' THEN 1 ELSE 0 END) AS anuladas
            FROM inscripcion
            GROUP BY participante_id
        ) e ON e.participante_id = p.id
        """;

    public List<Map<String, Object>> people(Long account) {
        return account == null
            ? db.queryForList(PEOPLE + " ORDER BY p.apellidos, p.nombres")
            : db.queryForList(PEOPLE + " WHERE p.cuenta_id = ?", account);
    }

    public List<Map<String, Object>> peopleByCourse(long courseId) {
        return db.queryForList("""
            SELECT p.id, p.dni, p.nombres, p.apellidos, p.correo, p.celular,
                   p.institucion, p.profesion, p.fecha_nacimiento AS nacimiento,
                   i.id AS inscripcion_id, i.codigo_inscripcion AS codigo,
                   i.estado AS estado_inscripcion, i.fecha_inscripcion AS fecha_inscripcion,
                   c.codigo AS curso_codigo, c.nombre AS curso_nombre
            FROM inscripcion i
            JOIN participante p ON p.id = i.participante_id
            JOIN curso c ON c.id = i.curso_id
            WHERE i.curso_id = ?
            ORDER BY p.apellidos, p.nombres
            """, courseId);
    }

    public void insertPerson(Account account, Person p) {
        db.update("""
            INSERT INTO participante (cuenta_id, dni, nombres, apellidos, correo, celular, institucion, profesion, fecha_nacimiento)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            account.id, p.dni(), p.nombres().strip(), p.apellidos().strip(), account.email,
            p.celular().strip(), clean(p.institucion()), clean(p.profesion()), p.nacimiento()
        );
    }

    public int updateOwnPerson(long accountId, Person p) {
        return db.update("""
            UPDATE participante
            SET dni = ?, nombres = ?, apellidos = ?, celular = ?, institucion = ?, profesion = ?, fecha_nacimiento = ?
            WHERE cuenta_id = ?
            """,
            p.dni(), p.nombres().strip(), p.apellidos().strip(), p.celular().strip(),
            clean(p.institucion()), clean(p.profesion()), p.nacimiento(), accountId
        );
    }

    public int editPerson(long id, Person p) {
        return db.update("""
            UPDATE participante
            SET dni = ?, nombres = ?, apellidos = ?, celular = ?, institucion = ?, profesion = ?, fecha_nacimiento = ?
            WHERE id = ?
            """,
            p.dni(), p.nombres().strip(), p.apellidos().strip(), p.celular().strip(),
            clean(p.institucion()), clean(p.profesion()), p.nacimiento(), id
        );
    }

    public List<Map<String, Object>> listings(long account, boolean admin) {
        return db.queryForList("""
            SELECT c.id, c.codigo, c.nombre, c.descripcion, c.fecha_inicio AS inicio, c.fecha_fin AS fin,
                   c.horario, c.modalidad, c.capacidad, c.estado,
                   COALESCE(x.ocupadas, 0) AS ocupadas, x.comprobante
            FROM curso c
            LEFT JOIN (
                SELECT i.curso_id, COUNT(*) AS ocupadas,
                       MAX(CASE WHEN p.cuenta_id = ? THEN i.codigo_inscripcion END) AS comprobante
                FROM inscripcion i
                JOIN participante p ON i.participante_id = p.id
                WHERE i.estado = 'ACTIVA'
                GROUP BY i.curso_id
            ) x ON x.curso_id = c.id
            WHERE ? = 1 OR c.estado = 'DISPONIBLE' OR x.comprobante IS NOT NULL
            ORDER BY c.fecha_inicio, c.id
            """, account, admin ? 1 : 0);
    }

    public Optional<Map<String, Object>> lock(long id) {
        return db.queryForList("SELECT id, capacidad, estado, fecha_inicio, fecha_fin FROM curso WHERE id = ? FOR UPDATE", id)
            .stream().findFirst();
    }

    public List<Long> seats(long id) {
        return db.queryForList("""
            SELECT participante_id FROM inscripcion WHERE curso_id = ? AND estado = 'ACTIVA' FOR UPDATE
            """, Long.class, id);
    }

    public Optional<Map<String, Object>> findEnrollment(long participantId, long courseId) {
        return db.queryForList("""
            SELECT id, estado, codigo_inscripcion
            FROM inscripcion
            WHERE participante_id = ? AND curso_id = ?
            FOR UPDATE
            """, participantId, courseId).stream().findFirst();
    }

    public Optional<Map<String, Object>> findEnrollmentById(long enrollmentId) {
        return db.queryForList("""
            SELECT id, curso_id, participante_id, estado
            FROM inscripcion
            WHERE id = ?
            """, enrollmentId).stream().findFirst();
    }

    public void save(Long id, Offering c) {
        if (id == null) {
            db.update("""
                INSERT INTO curso (codigo, nombre, descripcion, fecha_inicio, fecha_fin, horario, modalidad, capacidad, estado)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                c.codigo().strip().toUpperCase(Locale.ROOT), c.nombre().strip(), clean(c.descripcion()),
                c.inicio(), c.fin(), clean(c.horario()), c.modalidad(), c.capacidad(), c.estado()
            );
        } else {
            db.update("""
                UPDATE curso
                SET codigo = ?, nombre = ?, descripcion = ?, fecha_inicio = ?, fecha_fin = ?,
                    horario = ?, modalidad = ?, capacidad = ?, estado = ?
                WHERE id = ?
                """,
                c.codigo().strip().toUpperCase(Locale.ROOT), c.nombre().strip(), clean(c.descripcion()),
                c.inicio(), c.fin(), clean(c.horario()), c.modalidad(), c.capacidad(), c.estado(), id
            );
        }
    }

    public void deactivateCourse(long id) {
        db.update("UPDATE curso SET estado = 'INACTIVO' WHERE id = ?", id);
    }

    public void book(long person, long course, String code) {
        db.update("INSERT INTO inscripcion (participante_id, curso_id, codigo_inscripcion, estado) VALUES (?, ?, ?, 'ACTIVA')",
            person, course, code);
    }

    public void reactivateBooking(long enrollmentId, String code) {
        db.update("""
            UPDATE inscripcion
            SET estado = 'ACTIVA', codigo_inscripcion = ?, fecha_inscripcion = CURRENT_TIMESTAMP
            WHERE id = ?
            """, code, enrollmentId);
    }

    public int cancelEnrollment(long enrollmentId) {
        return db.update("UPDATE inscripcion SET estado = 'ANULADA' WHERE id = ? AND estado = 'ACTIVA'", enrollmentId);
    }

    public List<Map<String, Object>> report() {
        return db.queryForList("""
            SELECT i.id, i.codigo_inscripcion AS codigo, c.id AS curso_id, c.codigo AS curso,
                   c.nombre AS titulo, p.id AS participante_id, p.nombres, p.apellidos,
                   p.correo, p.institucion, i.estado, i.fecha_inscripcion AS fecha
            FROM inscripcion i
            JOIN participante p ON p.id = i.participante_id
            JOIN curso c ON c.id = i.curso_id
            ORDER BY c.codigo, p.apellidos, p.nombres
            """);
    }

    public List<Map<String, Object>> reportParticipantsEnrolled() {
        return db.queryForList("""
            SELECT p.id AS participante_id, p.nombres, p.apellidos, p.correo, p.celular,
                   p.institucion, p.profesion,
                   COUNT(i.id) AS cursos_activos,
                   MAX(i.fecha_inscripcion) AS ultima_inscripcion
            FROM participante p
            JOIN inscripcion i ON i.participante_id = p.id AND i.estado = 'ACTIVA'
            GROUP BY p.id, p.nombres, p.apellidos, p.correo, p.celular, p.institucion, p.profesion
            ORDER BY p.apellidos, p.nombres
            """);
    }

    public List<Map<String, Object>> reportParticipantsByCourse(Long courseId) {
        if (courseId == null) {
            return db.queryForList("""
                SELECT i.codigo_inscripcion AS codigo, c.codigo AS curso_codigo, c.nombre AS curso_nombre,
                       p.nombres, p.apellidos, p.correo, p.institucion, p.profesion,
                       i.estado, i.fecha_inscripcion AS fecha
                FROM inscripcion i
                JOIN participante p ON p.id = i.participante_id
                JOIN curso c ON c.id = i.curso_id
                ORDER BY c.codigo, p.apellidos, p.nombres
                """);
        }
        return db.queryForList("""
            SELECT i.codigo_inscripcion AS codigo, c.codigo AS curso_codigo, c.nombre AS curso_nombre,
                   p.nombres, p.apellidos, p.correo, p.institucion, p.profesion,
                   i.estado, i.fecha_inscripcion AS fecha
            FROM inscripcion i
            JOIN participante p ON p.id = i.participante_id
            JOIN curso c ON c.id = i.curso_id
            WHERE i.curso_id = ?
            ORDER BY p.apellidos, p.nombres
            """, courseId);
    }

    public List<Map<String, Object>> reportEnrollmentsByDate(java.sql.Timestamp from, java.sql.Timestamp toExclusive) {
        StringBuilder sql = new StringBuilder("""
            SELECT i.codigo_inscripcion AS codigo, c.codigo AS curso_codigo, c.nombre AS curso_nombre,
                   p.nombres, p.apellidos, p.correo, p.institucion,
                   i.estado, i.fecha_inscripcion AS fecha
            FROM inscripcion i
            JOIN participante p ON p.id = i.participante_id
            JOIN curso c ON c.id = i.curso_id
            WHERE 1 = 1
            """);
        List<Object> params = new ArrayList<>();
        if (from != null) {
            sql.append(" AND i.fecha_inscripcion >= ?");
            params.add(from);
        }
        if (toExclusive != null) {
            sql.append(" AND i.fecha_inscripcion < ?");
            params.add(toExclusive);
        }
        sql.append(" ORDER BY i.fecha_inscripcion DESC, c.codigo, p.apellidos");
        return db.queryForList(sql.toString(), params.toArray());
    }

    public List<Map<String, Object>> reportCourseMetrics(boolean excludeInactive) {
        String filter = excludeInactive ? "WHERE c.estado <> 'INACTIVO'" : "";
        return db.queryForList("""
            SELECT c.id, c.codigo, c.nombre, c.modalidad, c.fecha_inicio AS inicio, c.fecha_fin AS fin,
                   c.horario, c.capacidad, c.estado,
                   COALESCE(x.ocupadas, 0) AS ocupadas
            FROM curso c
            LEFT JOIN (
                SELECT curso_id, COUNT(*) AS ocupadas
                FROM inscripcion
                WHERE estado = 'ACTIVA'
                GROUP BY curso_id
            ) x ON x.curso_id = c.id
            """ + " " + filter + " ORDER BY c.fecha_inicio, c.id");
    }
}
