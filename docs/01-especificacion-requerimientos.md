# Especificación de Requerimientos y Matriz de Trazabilidad

**Proyecto:** Sistema Web de Registro e Inscripción de Participantes a Cursos de Capacitación Institucional (*Capacitación*)  
**Asignatura:** Arquitectura de Software — Proyecto 02 (Semana 17)  
**Repositorio local:** `capacitacion/` (rama `main`)  

---

## 1. Alcance y propósito del sistema

El sistema gestiona el registro de participantes, la consulta de identidad mediante proveedor autorizado, el catálogo institucional de cursos, la inscripción controlada por vacantes y unicidad, la administración de participantes y cursos, la emisión de cinco reportes exportables (Excel `.xlsx` y PDF `.pdf`) y la autenticación con autorización basada en roles (`STUDENT`, `ADMIN`).

De manera complementaria, la plataforma conserva un módulo secundario de aula virtual (`cap_course`, `cap_lesson`, `cap_enrollment`, `cap_progress`) mantenido en operación sin desviar el foco de los ocho requerimientos funcionales obligatorios.

---

## 2. Requerimientos Funcionales (RF01–RF08)

| Código | Nombre | Descripción resumida | Estado real |
| --- | --- | --- | --- |
| **RF01** | Registro de participantes | Registro y edición de ficha personal (`dni` de 8 dígitos, `nombres`, `apellidos`, `fecha_nacimiento`, `correo`, `celular` peruano `^9[0-9]{8}$`, `institucion`, `profesion`) con validaciones estrictas en React y Bean Validation, prevención de duplicados (`UNIQUE(dni)`, `UNIQUE(cuenta_id)`) y aislamiento por cuenta autenticada. | **Implementado y verificado** |
| **RF02** | Consulta automática de DNI | Adaptador backend `IdentityService` (`RestClient`) conforme al contrato oficial de ApiPeruDev (`POST https://api.apiperu.dev/dni`, Bearer token) controlado por `DNI_API_ENABLED`, `DNI_API_URL` y `DNI_API_TOKEN`; botón `Consultar` junto al DNI, autorización del titular (`consent`), límites por IP (`15/min`) y cuenta (`20s`, `10/h`), minimización a nombres/apellidos y confirmación antes de sobrescribir o guardar. | **Adaptador ApiPeruDev completo — Pendiente de consulta real autorizada** |
| **RF03** | Gestión y catálogo de cursos | Catálogo en tiempo real desde TiDB Cloud (`curso`) con código, nombre, descripción, fechas de inicio/fin, horario, modalidad (`VIRTUAL`, `PRESENCIAL`, `HIBRIDA`), capacidad, ocupadas, vacantes disponibles y estado (`DISPONIBLE`, `CERRADO`, `FINALIZADO`, `INACTIVO`). | **Implementado y verificado** |
| **RF04** | Inscripción a cursos | Selección de cursos disponibles con bloqueo pesimista `SELECT ... FOR UPDATE`, validación de estado, vigencia en zona `America/Lima`, vacantes, prevención de duplicados activos, generación de código único UUID, anulación con liberación inmediata de vacante y reinscripción controlada. | **Implementado y verificado (concurrencia SQL y HTTP E2E verificada en TiDB `capacitacion_test`)** |
| **RF05** | Administración de participantes | Listado administrativo de participantes, búsqueda por DNI/nombres/apellidos/correo, filtro por curso (`?cursoId=`), consulta y edición de fichas, visualización del estado de inscripciones (`ACTIVA`/`ANULADA`) y anulación administrativa con autorización obligatoria en backend. | **Implementado y verificado** |
| **RF06** | Administración de cursos | Alta, consulta, edición, validación de transiciones de estado (`DISPONIBLE`, `CERRADO`, `FINALIZADO`), eliminación lógica (`estado = 'INACTIVO'`) preservando el historial de inscripciones, y bloqueo de reducciones de capacidad por debajo de inscritos activos. | **Implementado y verificado** |
| **RF07** | Generación de reportes | Cinco reportes oficiales consultados desde TiDB y exportables a Excel (`.xlsx`) y PDF (`.pdf`) con filtros, totales, formato de fechas `es-PE`, protección contra fórmulas en Excel y minimización de datos personales (sin DNI): (1) General de participantes inscritos, (2) Participantes por curso, (3) Inscripciones por fechas, (4) Cursos con mayor demanda, (5) Vacantes disponibles. | **Implementado y verificado** |
| **RF08** | Autenticación y autorización | Inicio y cierre de sesión con `BCrypt`, JWT HMAC-SHA256 en cookie `HttpOnly` + `SameSite=Strict`, expiración de 1 hora, revocación por `revision`, protección CSRF por cookie/header (`X-XSRF-TOKEN`), roles `STUDENT`/`ADMIN`, respuestas `401`/`403`, rate limiting en login/registro (`429`), cabeceras HTTP de seguridad y procedimiento seguro `PromoverAdmin.ps1` sin credenciales incrustadas. | **Implementado y verificado (primer administrador promovido con `PromoverAdmin.ps1`)** |

---

## 3. Requerimientos No Funcionales (RNF)

| Código | Categoría | Especificación implementada |
| --- | --- | --- |
| **RNF01** | Seguridad en tránsito (BD) | Conexión obligatoria a TiDB Cloud mediante TLS con `sslMode=VERIFY_IDENTITY`, almacén `PKCS12` (`tidb.p12`) y `fallbackToSystemTrustStore=false`. |
| **RNF02** | Protección de secretos | Secretos (`TIDB_PASSWORD`, `TIDB_TRUSTSTORE_PASSWORD`, `JWT_SECRET`, `DNI_API_TOKEN`) fuera del código y excluidos en `.gitignore`; almacenamiento local cifrado con Windows DPAPI (`.env.local.secrets`). |
| **RNF03** | Integridad de esquema | Hibernate configurado con `spring.jpa.hibernate.ddl-auto=validate` y `spring.sql.init.mode=never` en ejecución real. |
| **RNF04** | Concurrencia e integridad | Transacciones `@Transactional` con bloqueo de fila `FOR UPDATE` en `curso` e `inscripcion`, claves foráneas y restricciones `UNIQUE` en base de datos. |
| **RNF05** | Seguridad Web | Cookies `HttpOnly`, protección CSRF, CORS restringido por `FRONTEND_ORIGIN`, cabeceras `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Permissions-Policy`, rate limiting en `/api/login` y `/api/register`. |
| **RNF06** | Privacidad | Los reportes exportados omiten el DNI; `IdentityService` minimiza campos (`dni`, `nombres`, `apellidos`) y no registra datos personales ni tokens en logs. |
| **RNF07** | Usabilidad y UI/UX | Diseño minimalista monocromático con Glassmorphism, Liquid Glass y Light Glass (identidad visual OpenLMS), modos claro (`#F5F5F7`) y oscuro (`#111113`), header flotante centrado, responsive (`375px` a `1920px`) y contraste WCAG 2.2 AA. |
| **RNF08** | Mantenibilidad | Arquitectura en capas estricta (Controller, Service, Repository, Entity, DTO, Config, Security, Exception) y pruebas automatizadas en JUnit 5 + Vitest. |

---

## 4. Matriz de Trazabilidad (RF01–RF08)

| RF | Componentes Frontend | Endpoints REST | Servicios Backend | Tablas BD | Pruebas Automatizadas | Estado | Evidencia |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **RF01** | `Person.jsx`, `Panel.tsx`, `Platform.tsx` | `GET /api/participant`, `POST /api/participant`, `PUT /api/participant` | `InstitutionService`, `InstitutionRepo` | `participante`, `cap_account` | `ApiTest#fullInstitutionalLifecycleAndSecurity` | Completo | `mvn test` (4/4), validación `400`/`409`/`200` |
| **RF02** | `Person.jsx` | `POST /api/participant/dni` | `IdentityService` | Ninguna (consulta externa ApiPeruDev) | `IdentityServiceTest` (4 pruebas con proveedor simulado) + `ApiTest` (`401`/`400`/`503`/`409`) | Pendiente de consulta real autorizada | `IdentityServiceTest` 4/4 OK; `503` sin token |
| **RF03** | `Offerings.jsx`, `Home.tsx`, `Platform.tsx` | `GET /api/offerings` | `InstitutionService`, `InstitutionRepo` | `curso`, `inscripcion` | `ApiTest` + consulta real `GET /api/offerings` | Completo | HTTP 200 real desde TiDB (`3` cursos) |
| **RF04** | `Offerings.jsx`, `Platform.tsx` | `PUT /api/offerings/{id}/enrollment`, `PUT /api/admin/enrollments/{id}/cancel` | `InstitutionService`, `InstitutionRepo` | `curso`, `participante`, `inscripcion` | `ApiTest` + `ProbarConcurrencia.ps1` + E2E HTTP sobre `capacitacion_test` | Completo | `[200, 409]` y `active=1` en H2 y TiDB Cloud (`capacitacion_test`) |
| **RF05** | `InstitutionAdmin.jsx`, `Person.jsx` | `GET /api/admin/participants?cursoId=`, `PUT /api/admin/participants/{id}`, `GET /api/admin/enrollments`, `PUT /api/admin/enrollments/{id}/cancel` | `InstitutionService`, `InstitutionRepo` | `participante`, `inscripcion`, `curso` | `ApiTest` (edición admin, filtro por curso, anulación, `403` para `STUDENT`) | Completo | `ApiTest` OK |
| **RF06** | `InstitutionAdmin.jsx` | `POST /api/admin/offerings`, `PUT /api/admin/offerings/{id}`, `DELETE /api/admin/offerings/{id}` | `InstitutionService`, `InstitutionRepo` | `curso`, `inscripcion` | `ApiTest` (`DISPONIBLE`, `CERRADO`, `FINALIZADO`, `INACTIVO`, historial preservado) | Completo | `ApiTest` OK |
| **RF07** | `InstitutionAdmin.jsx`, `reports.js` | `GET /api/admin/reports/participants-enrolled`, `/participants-by-course`, `/enrollments-by-date`, `/top-courses`, `/available-seats` | `InstitutionService`, `InstitutionRepo` | `participante`, `curso`, `inscripcion` | `ApiTest` + E2E TiDB (`5/5`) + `reports.test.js` (5 reportes en Excel y PDF) | Completo | `mvn test` + `vitest` (8/8) + TiDB `5/5` |
| **RF08** | `Auth.tsx`, `App.tsx`, `Admin.tsx`, `api.ts` | `GET /api/csrf`, `POST /api/register`, `POST /api/login`, `POST /api/logout`, `GET /api/me`, `GET /api/admin/users`, `PUT /api/admin/users/{id}/role` | `Api`, `Sessions`, `Security`, `AuthRateLimiter` | `cap_account` | `ApiTest` + E2E TiDB (`403`/`401`) + `PromoverAdmin.ps1` | Completo | `ApiTest` + promoción real ID `1` (`revision 1->2`, BCrypt intacto) |
