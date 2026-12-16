# Modelo Entidad-Relación (Esquema Real `capacitacion_db`)

El diagrama representa exactamente las **9 tablas reales** existentes en `capacitacion_db` (TiDB Cloud `v8.5.3-serverless`), diferenciando las tablas institucionales obligatorias del Proyecto 02, las tablas de plataforma de autenticación/aula virtual y la tabla legada `usuario`.

```mermaid
erDiagram
    cap_account {
        BIGINT id PK "AUTO_INCREMENT"
        VARCHAR name "NOT NULL"
        VARCHAR email UK "NOT NULL · UNIQUE"
        VARCHAR password_hash "NOT NULL · BCrypt"
        VARCHAR role "NOT NULL · STUDENT | ADMIN"
        BIGINT revision "NOT NULL · Revocación JWT"
        BIGINT version "NOT NULL · @Version"
    }

    participante {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT cuenta_id FK "NULL · UNIQUE -> cap_account(id)"
        CHAR dni UK "CHAR(8) NOT NULL · UNIQUE"
        VARCHAR nombres "VARCHAR(100) NOT NULL"
        VARCHAR apellidos "VARCHAR(150) NOT NULL"
        VARCHAR correo "VARCHAR(150) NOT NULL"
        VARCHAR celular "VARCHAR(15) NOT NULL"
        VARCHAR institucion "VARCHAR(200) NULL"
        VARCHAR profesion "VARCHAR(100) NULL"
        DATE fecha_nacimiento "NULL"
    }

    curso {
        BIGINT id PK "AUTO_INCREMENT"
        VARCHAR codigo UK "VARCHAR(20) NOT NULL · UNIQUE"
        VARCHAR nombre "VARCHAR(200) NOT NULL"
        TEXT descripcion "NULL"
        DATE fecha_inicio "NOT NULL"
        DATE fecha_fin "NOT NULL · CHECK(>= fecha_inicio)"
        VARCHAR horario "VARCHAR(100) NULL"
        VARCHAR modalidad "VARCHAR(20) NOT NULL"
        INT capacidad "NOT NULL · CHECK(> 0)"
        VARCHAR estado "VARCHAR(20) NOT NULL · DEFAULT DISPONIBLE"
    }

    inscripcion {
        BIGINT id PK "AUTO_INCREMENT"
        VARCHAR codigo_inscripcion UK "VARCHAR(40) NOT NULL · UNIQUE"
        TIMESTAMP fecha_inscripcion "NOT NULL · DEFAULT CURRENT_TIMESTAMP"
        VARCHAR estado "VARCHAR(20) NOT NULL · DEFAULT ACTIVA"
        BIGINT participante_id FK "NOT NULL -> participante(id)"
        BIGINT curso_id FK "NOT NULL -> curso(id)"
    }

    cap_course {
        BIGINT id PK "AUTO_INCREMENT"
        VARCHAR title "NOT NULL"
        TEXT description "NOT NULL"
        VARCHAR category "NOT NULL"
        TEXT image "NOT NULL"
        VARCHAR instructor "NOT NULL"
        BIT published "NOT NULL"
        BIT archived "NOT NULL"
        INT capacity "NOT NULL · DEFAULT 30 (V2)"
        TIMESTAMP created_at "NOT NULL"
    }

    cap_lesson {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT course_id FK "NOT NULL -> cap_course(id)"
        VARCHAR title "NOT NULL"
        TEXT content "NOT NULL"
        INT position "NOT NULL"
    }

    cap_enrollment {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT student_id FK "NOT NULL -> cap_account(id)"
        BIGINT course_id FK "NOT NULL -> cap_course(id)"
    }

    cap_progress {
        BIGINT enrollment_id PK,FK "-> cap_enrollment(id)"
        BIGINT lesson_id PK,FK "-> cap_lesson(id)"
    }

    usuario {
        BIGINT id PK "Tabla legada conservada sin uso de permisos"
        VARCHAR username UK "UNIQUE"
        VARCHAR email UK "UNIQUE"
        VARCHAR password "Legacy"
        VARCHAR rol "Legacy"
    }

    cap_account ||--o| participante : "posee ficha (cuenta_id UNIQUE)"
    participante ||--o{ inscripcion : "realiza (UQ participante_id, curso_id)"
    curso ||--o{ inscripcion : "recibe"

    cap_account ||--o{ cap_enrollment : "aula virtual"
    cap_course ||--o{ cap_enrollment : "aula virtual"
    cap_course ||--o{ cap_lesson : "contiene"
    cap_enrollment ||--o{ cap_progress : "registra avance"
    cap_lesson ||--o{ cap_progress : "completada en"
```

---

## Clasificación de tablas en `capacitacion_db`

1. **Núcleo obligatorio del Proyecto 02 (acceso vía Spring JDBC + JPA auth):**
   - `cap_account`: Identidad de acceso, contraseña `BCrypt`, rol (`STUDENT`/`ADMIN`) y revocación de sesiones (`revision`).
   - `participante`: Datos personales del participante enlazados 1:1 con `cap_account` mediante `cuenta_id` (agregado en `V2__institution.sql`).
   - `curso`: Oferta de cursos institucionales (actualmente 3 cursos reales cargados en `capacitacion_db`).
   - `inscripcion`: Registro de inscripciones institucionales con `UNIQUE(participante_id, curso_id)` y `UNIQUE(codigo_inscripcion)`.
2. **Módulo complementario de aula virtual (acceso vía Spring Data JPA):**
   - `cap_course`, `cap_lesson`, `cap_enrollment`, `cap_progress` (creadas en `V1__platform.sql`; `cap_course.capacity` agregada en `V2__institution.sql`).
3. **Tabla legada conservada sin alteración:**
   - `usuario`: Preexistente en la base de datos antes de la integración de `cap_account`; se mantiene intacta por restricción de no eliminar tablas y no otorga acceso ni privilegios en Spring Security.
