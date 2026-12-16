# Documentación de Endpoints REST (`/api`)

- **Base URL local:** `http://localhost:8080/api`
- **Origen permitido (CORS):** Configurable mediante `FRONTEND_ORIGIN` (local: `http://localhost:4444`).
- **Autenticación:** Cookie `HttpOnly` (`cap_session`) con JWT HMAC-SHA256 (expiración 1 hora, `SameSite=Strict`).
- **Protección CSRF:** Todas las operaciones de escritura (`POST`, `PUT`, `DELETE`) requieren obtener previamente `GET /api/csrf` y enviar la cabecera `X-XSRF-TOKEN`.
- **Cabeceras de seguridad:** `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`.

---

## 1. Autenticación y Seguridad (RF08 — `Api.java`)

| Método | Ruta | Acceso | Descripción | Códigos HTTP |
| --- | --- | --- | --- | --- |
| `GET` | `/api/csrf` | Público | Emite token CSRF y cookie `XSRF-TOKEN`. | `200` |
| `POST` | `/api/register` | Público + CSRF + Rate Limit | Registra cuenta nueva (siempre rol `STUDENT`, contraseña `BCrypt`). | `200`, `400`, `403`, `409`, `429` |
| `POST` | `/api/login` | Público + CSRF + Rate Limit | Autentica credenciales y emite cookie JWT. | `200`, `400`, `401`, `403`, `429` |
| `POST` | `/api/logout` | Autenticado + CSRF | Incrementa `revision` (revoca JWT) y limpia cookie. | `200`, `401`, `403` |
| `GET` | `/api/me` | Autenticado | Devuelve `{ id, name, email, role }`. | `200`, `401` |
| `GET` | `/api/admin/users` | `ADMIN` | Lista cuentas registradas (sin `password_hash`). | `200`, `401`, `403` |
| `PUT` | `/api/admin/users/{id}/role` | `ADMIN` + CSRF | Cambia rol de otra cuenta (`STUDENT`/`ADMIN`) y revoca sus sesiones (`revision + 1`). | `200`, `400`, `401`, `403`, `404` |

---

## 2. Participantes e Identidad (RF01, RF02, RF05 — `InstitutionApi.java`)

| Método | Ruta | Acceso | Descripción | Códigos HTTP |
| --- | --- | --- | --- | --- |
| `GET` | `/api/participant` | Autenticado | Devuelve `{ person, lookup }` con la ficha del usuario y si el proveedor DNI está habilitado. | `200`, `401` |
| `POST` | `/api/participant` | Autenticado + CSRF | Crea ficha de participante asociada a la cuenta (`dni`, `nombres`, `apellidos`, `celular`, `institucion`, `profesion`, `nacimiento`). | `200`, `400`, `401`, `403`, `409` |
| `PUT` | `/api/participant` | Autenticado + CSRF | Actualiza únicamente la ficha del propio participante autenticado. | `200`, `400`, `401`, `403`, `404`, `409` |
| `POST` | `/api/participant/dni` | Autenticado + CSRF | Consulta DNI de 8 dígitos vía `IdentityService` (throttling 20s/cuenta). | `200`, `400`, `401`, `404`, `429`, `502`, `503` |
| `GET` | `/api/admin/participants` | `ADMIN` | Lista participantes (opcional `?cursoId={id}` para filtrar por curso). | `200`, `401`, `403` |
| `PUT` | `/api/admin/participants/{id}` | `ADMIN` + CSRF | Edita ficha personal de un participante. | `200`, `400`, `401`, `403`, `404`, `409` |

---

## 3. Catálogo de Cursos e Inscripciones (RF03, RF04, RF06 — `InstitutionApi.java`)

| Método | Ruta | Acceso | Descripción | Códigos HTTP |
| --- | --- | --- | --- | --- |
| `GET` | `/api/offerings` | Público / Autenticado | Lista cursos desde TiDB con `ocupadas`, `disponibles`, `vencido` y `comprobante` (excluye `INACTIVO` para público/estudiantes). | `200` |
| `PUT` | `/api/offerings/{id}/enrollment` | Autenticado + CSRF | Inscribe (o reactiva inscripción anulada) bloqueando fila `FOR UPDATE`; retorna `{ codigo }`. | `200`, `401`, `403`, `404`, `409` |
| `POST` | `/api/admin/offerings` | `ADMIN` + CSRF | Crea curso institucional (rechaza `INACTIVO` directo y `fin < inicio`). | `200`, `400`, `401`, `403`, `409` |
| `PUT` | `/api/admin/offerings/{id}` | `ADMIN` + CSRF | Edita curso, valida transiciones de estado y capacidad >= inscritos activos. | `200`, `400`, `401`, `403`, `404`, `409` |
| `DELETE` | `/api/admin/offerings/{id}` | `ADMIN` + CSRF | Eliminación lógica (`estado = 'INACTIVO'`) preservando el historial de inscripciones. | `200`, `401`, `403`, `404`, `409` |
| `GET` | `/api/admin/enrollments` | `ADMIN` | Lista todas las inscripciones (`ACTIVA` y `ANULADA`). | `200`, `401`, `403` |
| `PUT` | `/api/admin/enrollments/{id}/cancel` | `ADMIN` + CSRF | Anula inscripción (`ANULADA`) bloqueando fila de curso y liberando la vacante. | `200`, `401`, `403`, `404`, `409` |

---

## 4. Cinco Reportes Obligatorios (RF07 — `InstitutionApi.java`)

Todos requieren rol `ADMIN` (`401` sin sesión, `403` si `STUDENT`). Ninguno expone el DNI en columnas exportadas.

| # | Método | Ruta | Parámetros | Descripción |
| --- | --- | --- | --- | --- |
| 1 | `GET` | `/api/admin/reports/participants-enrolled` | — | Reporte general de participantes con inscripciones activas y conteo de cursos activos. |
| 2 | `GET` | `/api/admin/reports/participants-by-course` | `?cursoId=` (opcional) | Reporte de participantes por curso con constancia, estado y fecha. |
| 3 | `GET` | `/api/admin/reports/enrollments-by-date` | `?desde=YYYY-MM-DD&hasta=YYYY-MM-DD` (opcionales) | Reporte de inscripciones por rango de fechas (zona `America/Lima`; `400` si `hasta < desde`). |
| 4 | `GET` | `/api/admin/reports/top-courses` | — | Reporte de cursos ordenados por mayor número de participantes (`inscritos DESC`, incluye `ocupacion_pct`). |
| 5 | `GET` | `/api/admin/reports/available-seats` | — | Reporte de vacantes disponibles en cursos no inactivos (`capacidad`, `ocupadas`, `disponibles`). |

---

## 5. Módulo Complementario de Aula Virtual (`Api.java`)

- `GET /api/courses` (Público / Autenticado)
- `PUT /api/enroll/{course}` y `PUT /api/enroll/{course}/{lesson}` (Autenticado + CSRF)
- `POST/PUT/DELETE /api/admin/courses`, `POST/PUT/DELETE /api/admin/courses/{id}/lessons` (`ADMIN` + CSRF)
