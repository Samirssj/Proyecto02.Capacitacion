# Documentación de Base de Datos y Diccionario de Datos

## 1. Motor de base de datos: TiDB Cloud vs MySQL Server

La aplicación utiliza **TiDB Cloud Serverless** (`8.0.11-TiDB-v8.5.3-serverless`), base de datos SQL distribuida **compatible con el protocolo y la sintaxis de MySQL 8.0**, pero **arquitectónicamente distinta de MySQL Server**:

| Característica | MySQL Server (InnoDB) | TiDB Cloud (implementado en Capacitación) | Impacto en el sistema |
| --- | --- | --- | --- |
| **Almacenamiento** | Nodo único / replicación primaria | Distribuido (TiKV + Raft consensus) | Alta disponibilidad gestionada en la nube. |
| **Índices y claves primarias** | Índice clúster InnoDB | Claves primarias clúster (`CLUSTERED`) | Las llaves `BIGINT AUTO_INCREMENT` mantienen compatibilidad directa con Hibernate y JDBC. |
| **Transacciones y bloqueos** | Bloqueo pesimista InnoDB local | Transacciones distribuidas pesimistas por defecto (`SELECT ... FOR UPDATE`) | `InstitutionService.enroll()` y `cancelEnrollment()` bloquean la fila del curso (`FOR UPDATE`) antes de validar cupos. |
| **Compatibilidad JDBC / Hibernate** | `MySQLDialect` + `mysql-connector-j` | Mismo driver `mysql-connector-j` con `sslMode=VERIFY_IDENTITY` | `spring.jpa.hibernate.ddl-auto=validate` valida las entidades JPA al arranque sin errores. |
| **Pruebas unitarias H2** | Motor en memoria distinto | Motor en memoria distinto (`MODE=MySQL`) | Las pruebas en H2 verifican reglas de negocio, pero **no sustituyen** pruebas de concurrencia sobre TiDB/MySQL real (se provee `ProbarConcurrencia.ps1`). |

---

## 2. Seguridad de conexión y migraciones

- **Base exclusiva:** `capacitacion_db` en `gateway01.ap-northeast-1.prod.aws.tidbcloud.com:4000`.
- **Cifrado obligatorio:** TLS negociado (`TLS_AES_128_GCM_SHA256`), `sslMode=VERIFY_IDENTITY`, almacén local PKCS12 (`tidb.p12` con CA pública `ISRG Root X1`) y `fallbackToSystemTrustStore=false`.
- **Integridad:** `spring.jpa.hibernate.ddl-auto=validate` y `spring.sql.init.mode=never`.
- **Migraciones aplicadas:**
  - `V1__platform.sql`: Creación de `cap_account`, `cap_course`, `cap_lesson`, `cap_enrollment`, `cap_progress`.
  - `V2__institution.sql`: Agregó `participante.cuenta_id` (`UNIQUE` + `FK -> cap_account(id)`) y `cap_course.capacity` (`INT NOT NULL DEFAULT 30`).
- **Migraciones adicionales:** No fue necesaria ninguna migración `V3`, ya que `curso.estado` (`VARCHAR(20)`) e `inscripcion.estado` (`VARCHAR(20)`) admiten nativamente `FINALIZADO`, `INACTIVO` y `ANULADA`.

---

## 3. Diccionario de Datos (Tablas Obligatorias y de Plataforma)

### 3.1 `cap_account` (Autenticación y roles — RF08)
| Columna | Tipo | Nulo | Restricciones | Descripción |
| --- | --- | --- | --- | --- |
| `id` | `BIGINT` | NO | `PK`, `AUTO_INCREMENT` | Identificador único de cuenta. |
| `name` | `VARCHAR(255)` | NO | — | Nombre visible de la cuenta. |
| `email` | `VARCHAR(255)` | NO | `UNIQUE` | Correo de acceso (normalizado a minúsculas). |
| `password_hash` | `VARCHAR(255)` | NO | — | Hash `BCrypt` de la contraseña. |
| `role` | `VARCHAR(255)` | NO | — | Rol asignado: `STUDENT` o `ADMIN`. |
| `revision` | `BIGINT` | NO | — | Contador incrementado al cerrar sesión o cambiar rol para invalidar JWT previos. |
| `version` | `BIGINT` | NO | — | Control de concurrencia optimista JPA (`@Version`). |

### 3.2 `participante` (Ficha personal — RF01 / RF05)
| Columna | Tipo | Nulo | Restricciones | Descripción |
| --- | --- | --- | --- | --- |
| `id` | `BIGINT` | NO | `PK`, `AUTO_INCREMENT` | Identificador del participante. |
| `cuenta_id` | `BIGINT` | SÍ | `UNIQUE`, `FK -> cap_account(id)` | Vinculación 1:1 con la cuenta autenticada. |
| `dni` | `CHAR(8)` | NO | `UNIQUE` | Documento Nacional de Identidad (8 dígitos). |
| `nombres` | `VARCHAR(100)` | NO | — | Nombres del participante. |
| `apellidos` | `VARCHAR(150)` | NO | — | Apellidos del participante. |
| `correo` | `VARCHAR(150)` | NO | — | Correo institucional/personal (heredado de `cap_account.email`). |
| `celular` | `VARCHAR(15)` | NO | — | Número de celular peruano validado por negocio con `^9[0-9]{8}$` (9 dígitos iniciando con 9). |
| `institucion` | `VARCHAR(200)` | SÍ | — | Institución de procedencia. |
| `profesion` | `VARCHAR(100)` | SÍ | — | Profesión u ocupación. |
| `fecha_nacimiento` | `DATE` | SÍ | — | Fecha de nacimiento (validada `< hoy` en backend y frontend). |

### 3.3 `curso` (Catálogo y gestión — RF03 / RF06)
| Columna | Tipo | Nulo | Restricciones | Descripción |
| --- | --- | --- | --- | --- |
| `id` | `BIGINT` | NO | `PK`, `AUTO_INCREMENT` | Identificador único del curso. |
| `codigo` | `VARCHAR(20)` | NO | `UNIQUE` | Código institucional del curso (ej. `CAP-001`). |
| `nombre` | `VARCHAR(200)` | NO | — | Nombre oficial del curso. |
| `descripcion` | `TEXT` | SÍ | — | Detalle temático del curso. |
| `fecha_inicio` | `DATE` | NO | — | Fecha de inicio del curso. |
| `fecha_fin` | `DATE` | NO | `CHECK (fecha_fin >= fecha_inicio)` | Fecha de finalización del curso. |
| `horario` | `VARCHAR(100)` | SÍ | — | Horario programado. |
| `modalidad` | `VARCHAR(20)` | NO | — | `VIRTUAL`, `PRESENCIAL` o `HIBRIDA`. |
| `capacidad` | `INT` | NO | `CHECK (capacidad > 0)` | Vacantes máximas del curso. |
| `estado` | `VARCHAR(20)` | NO | `DEFAULT 'DISPONIBLE'` | `DISPONIBLE`, `CERRADO`, `FINALIZADO` o `INACTIVO` (eliminación lógica). |

### 3.4 `inscripcion` (Inscripciones y vacantes — RF04 / RF07)
| Columna | Tipo | Nulo | Restricciones | Descripción |
| --- | --- | --- | --- | --- |
| `id` | `BIGINT` | NO | `PK`, `AUTO_INCREMENT` | Identificador único de la inscripción. |
| `codigo_inscripcion` | `VARCHAR(40)` | NO | `UNIQUE` | Constancia única generada con `UUID.randomUUID()`. |
| `fecha_inscripcion` | `TIMESTAMP` | NO | `DEFAULT CURRENT_TIMESTAMP` | Fecha y hora UTC de registro/reactivación. |
| `estado` | `VARCHAR(20)` | NO | `DEFAULT 'ACTIVA'` | `ACTIVA` o `ANULADA`. |
| `participante_id` | `BIGINT` | NO | `FK -> participante(id)`, `UQ(participante_id, curso_id)` | Participante inscrito. |
| `curso_id` | `BIGINT` | NO | `FK -> curso(id)`, `UQ(participante_id, curso_id)` | Curso asociado. |

### 3.5 Tablas complementarias de plataforma (`V1__platform.sql` y `V2__institution.sql`)
- `cap_course(id, title, description, category, image, instructor, published, archived, capacity, created_at)`
- `cap_lesson(id, course_id FK, title, content, position)`
- `cap_enrollment(id, student_id FK, course_id FK, UNIQUE(student_id, course_id))`
- `cap_progress(enrollment_id PK/FK, lesson_id PK/FK)`
- `usuario` *(legada, 0 registros, sin uso en Spring Security)*
