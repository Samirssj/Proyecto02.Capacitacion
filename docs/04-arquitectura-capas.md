# Diagrama de Arquitectura en Capas

## 1. Vista general de capas

El sistema implementa una arquitectura web desacoplada cliente-servidor con backend en capas estrictas sobre Spring Boot 4.2.0 (Java 17) y persistencia en TiDB Cloud compatible con MySQL sobre TLS.

```mermaid
flowchart TB
    subgraph Client["Capa de Presentación (Frontend SPA — React 19 + Vite 7 · Puerto 4444)"]
        UI["Páginas y Componentes\nHome.tsx · Auth.tsx · Panel.tsx\nOfferings.jsx · Person.jsx · InstitutionAdmin.jsx · Admin.tsx"]
        State["Estado y Contexto\nPlatform.tsx · useTheme.ts"]
        ServicesFE["Servicios Frontend\napi.ts (Axios + CSRF + withCredentials)\nreports.js (ExcelJS + jsPDF)"]
        Styles["Sistema de Diseño\nbase.css · institution.css\n(OpenLMS Monocromático · Liquid/Light Glass)"]
    end

    subgraph SecurityLayer["Capa de Seguridad y Configuración (Spring Security)"]
        Filter["Security.java\nCORS · CSRF Cookie · Headers HTTP · RBAC"]
        JWT["Sessions.java\nJWT HS256 (Cookie HttpOnly, 1h, revocación por revision)"]
        Limiter["AuthRateLimiter.java\nVentana deslizante 15 req / 60s (Login & Registro)"]
        Exc["Errors.java\n@RestControllerAdvice (400/401/403/404/409/429/502/503)"]
    end

    subgraph ControllerLayer["Capa de Controladores REST (/api/** · Puerto 8080)"]
        InstAPI["InstitutionApi.java\nRF01–RF07 (Participantes, Cursos, Inscripciones, 5 Reportes)"]
        CoreAPI["Api.java\nRF08 (Auth, CSRF, Roles) + Aula Virtual"]
        DTOs["DTOs con Bean Validation\nInstitution.java · Models.java"]
    end

    subgraph ServiceLayer["Capa de Negocio y Transacciones (@Service / @Transactional)"]
        InstSvc["InstitutionService.java\nReglas de vacantes, estados, anulación, reportes"]
        IdSvc["IdentityService.java\nAdaptador HTTPS DNI (RestClient + timeouts + throttle)"]
        CatSvc["Catalog.java\nLógica de cursos y progreso del aula virtual"]
    end

    subgraph DataLayer["Capa de Persistencia (Spring JDBC + Spring Data JPA)"]
        JDBC["InstitutionRepo.java (JdbcTemplate)\ncurso · participante · inscripcion (FOR UPDATE)"]
        JPA["Repositorios JPA / Hibernate (ddl-auto=validate)\nAccountRepo · CourseRepo · LessonRepo · EnrollmentRepo"]
    end

    subgraph External["Infraestructura Externa"]
        TiDB[("TiDB Cloud · capacitacion_db\nTLS VERIFY_IDENTITY + tidb.p12 (PKCS12)")]
        DNI["Proveedor Autorizado DNI\n(HTTPS POST Bearer · Opcional / Pendiente)"]
    end

    UI --> State --> ServicesFE
    ServicesFE -- "HTTPS/HTTP JSON + Cookies + X-XSRF-TOKEN" --> Filter
    Filter --> JWT --> ControllerLayer
    ControllerLayer --> Limiter
    ControllerLayer --> DTOs
    ControllerLayer -. "Excepciones" .-> Exc
    InstAPI --> InstSvc
    InstAPI --> IdSvc
    CoreAPI --> CatSvc
    InstSvc --> JDBC
    CatSvc --> JPA
    JWT --> JPA
    JDBC -- "TLS 1.3 / PKCS12" --> TiDB
    JPA -- "TLS 1.3 / PKCS12" --> TiDB
    IdSvc -. "HTTPS si DNI_API_ENABLED=true" .-> DNI
```

---

## 2. Separación de responsabilidades verificada

| Capa | Paquete / Carpeta | Responsabilidad estricta |
| --- | --- | --- |
| **Presentación** | `frontend/src/` | Renderizado SPA, validación de UX, manejo de estado de sesión/tema, descarga de reportes `.xlsx`/`.pdf` y consumo REST. |
| **Configuración / Seguridad** | `backend/.../config`, `backend/.../security` | Autorización por ruta y método HTTP, validación de cookies JWT, protección CSRF, cabeceras de seguridad y rate limiting. |
| **Controladores** | `backend/.../controller` | Recepción HTTP, validación declarativa `@Valid` mediante DTOs y delegación inmediata a servicios (sin lógica de negocio ni SQL). |
| **DTOs** | `backend/.../dto` | Contratos inmutables (`record`) con anotaciones Jakarta Validation que evitan exponer entidades internas o hashes de contraseñas. |
| **Servicios** | `backend/.../service` | Reglas de negocio, validación de transiciones de estado, límites transaccionales `@Transactional`, bloqueos pesimistas y cálculos de reportes. |
| **Repositorios** | `backend/.../repository` | Consultas parametrizadas (`JdbcTemplate` para tablas institucionales; `JpaRepository` para entidades de plataforma). |
| **Entidades** | `backend/.../entity` | Mapeo ORM de `cap_account`, `cap_course`, `cap_lesson` y `cap_enrollment` validado al inicio por Hibernate (`ddl-auto=validate`). |
| **Excepciones** | `backend/.../exception` | Traducción homogénea de errores de validación, conflictos de integridad y fallos externos sin filtrar trazas internas ni PII. |

---

## 3. Nota sobre JavaScript y TypeScript en el Frontend

El enunciado académico solicita React con JavaScript. El proyecto existente combina **JavaScript (`.js`, `.jsx`)** y **TypeScript (`.ts`, `.tsx`)** en el mismo proyecto Vite 7 (`allowJs: true` en `tsconfig.json`):

- **Módulos institucionales en JavaScript:** `Offerings.jsx`, `Person.jsx`, `InstitutionAdmin.jsx`, `reports.js`, `reports.test.js`.
- **Núcleo de plataforma en TypeScript:** `App.tsx`, `main.tsx`, `Auth.tsx`, `Home.tsx`, `Panel.tsx`, `Admin.tsx`, `Platform.tsx`, `api.ts`, `useTheme.ts`, `types/index.ts`.

Por decisión arquitectónica aprobada para evitar regresiones innecesarias, se conserva esta coexistencia limpia verificada por `tsc --noEmit && vite build` y `vitest run`.
