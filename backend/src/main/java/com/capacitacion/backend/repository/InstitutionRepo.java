package com.capacitacion.backend.repository;

import com.capacitacion.backend.dto.Institution.*;
import com.capacitacion.backend.entity.Account;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import java.util.*;

@Repository
public class InstitutionRepo {
    private final JdbcTemplate db;
    public InstitutionRepo(JdbcTemplate db) { this.db=db; }

    private static final String PEOPLE = """
        SELECT id,dni,nombres,apellidos,correo,celular,institucion,profesion,fecha_nacimiento AS nacimiento
        FROM participante
        """;
    public List<Map<String,Object>> people(Long account) {
        return account==null ? db.queryForList(PEOPLE+" ORDER BY apellidos,nombres")
            : db.queryForList(PEOPLE+" WHERE cuenta_id=?",account);
    }
    public void insertPerson(Account account,Person p) {
        db.update("""
            INSERT INTO participante (cuenta_id,dni,nombres,apellidos,correo,celular,institucion,profesion,fecha_nacimiento)
            VALUES (?,?,?,?,?,?,?,?,?)
            """,account.id,p.dni(),p.nombres().strip(),p.apellidos().strip(),account.email,p.celular(),
            p.institucion(),p.profesion(),p.nacimiento());
    }
    public int editPerson(long id,Person p) {
        return db.update("""
            UPDATE participante SET dni=?,nombres=?,apellidos=?,celular=?,institucion=?,profesion=?,fecha_nacimiento=?
            WHERE id=?
            """,p.dni(),p.nombres().strip(),p.apellidos().strip(),p.celular(),p.institucion(),p.profesion(),p.nacimiento(),id);
    }
    public List<Map<String,Object>> listings(long account,boolean admin) {
        return db.queryForList("""
            SELECT c.id,c.codigo,c.nombre,c.descripcion,c.fecha_inicio AS inicio,c.fecha_fin AS fin,
                c.horario,c.modalidad,c.capacidad,c.estado,COALESCE(x.ocupadas,0) AS ocupadas,x.comprobante
            FROM curso c LEFT JOIN (
                SELECT i.curso_id,COUNT(*) AS ocupadas,
                    MAX(CASE WHEN p.cuenta_id=? THEN i.codigo_inscripcion END) AS comprobante
                FROM inscripcion i JOIN participante p ON i.participante_id=p.id
                WHERE i.estado='ACTIVA' GROUP BY i.curso_id
            ) x ON x.curso_id=c.id
            WHERE ?=1 OR c.estado='DISPONIBLE' OR x.comprobante IS NOT NULL
            ORDER BY c.fecha_inicio,c.id
            """,account,admin?1:0);
    }
    public Optional<Map<String,Object>> lock(long id) {
        return db.queryForList("SELECT capacidad,estado,fecha_fin FROM curso WHERE id=? FOR UPDATE",id)
            .stream().findFirst();
    }
    public List<Long> seats(long id) {
        return db.queryForList("""
            SELECT participante_id FROM inscripcion WHERE curso_id=? AND estado='ACTIVA' FOR UPDATE
            """,Long.class,id);
    }
    public void save(Long id,Offering c) {
        if(id==null) db.update("""
            INSERT INTO curso(codigo,nombre,descripcion,fecha_inicio,fecha_fin,horario,modalidad,capacidad,estado)
            VALUES (?,?,?,?,?,?,?,?,?)
            """,c.codigo(),c.nombre(),c.descripcion(),c.inicio(),c.fin(),c.horario(),c.modalidad(),c.capacidad(),c.estado());
        else db.update("""
            UPDATE curso SET codigo=?,nombre=?,descripcion=?,fecha_inicio=?,fecha_fin=?,horario=?,modalidad=?,capacidad=?,estado=?
            WHERE id=?
            """,c.codigo(),c.nombre(),c.descripcion(),c.inicio(),c.fin(),c.horario(),c.modalidad(),c.capacidad(),c.estado(),id);
    }
    public void book(long person,long course,String code) {
        db.update("INSERT INTO inscripcion(participante_id,curso_id,codigo_inscripcion) VALUES (?,?,?)",person,course,code);
    }
    public List<Map<String,Object>> report() {
        return db.queryForList("""
            SELECT i.codigo_inscripcion AS codigo,c.codigo AS curso,c.nombre AS titulo,p.nombres,p.apellidos,
                p.correo,i.estado,i.fecha_inscripcion AS fecha
            FROM inscripcion i JOIN participante p ON p.id=i.participante_id JOIN curso c ON c.id=i.curso_id
            ORDER BY c.codigo,p.apellidos,p.nombres
            """);
    }
}
