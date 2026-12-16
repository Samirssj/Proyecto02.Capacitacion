# Plan y Evidencias de Pruebas Funcionales y de Integración

> Todos los resultados registrados en este documento corresponden a ejecuciones reales realizadas sobre el código actual. Las pruebas pendientes de autorización o de proveedor externo se señalan explícitamente.

---

## 1. Resumen de ejecución de pruebas automatizadas

| Suite | Comando ejecutado | Resultado real | Cobertura principal |
| --- | --- | --- | --- |
| **Backend JUnit 5** | `mvn -o -B test` | **4 / 4 PASADAS** (`BUILD SUCCESS`) | `ApiTest` (1 prueba integral RF01–RF08 + seguridad + concurrencia H2) y `IdentityServiceTest` (3 pruebas unitarias de contrato RF02). |
| **Backend Build JAR** | `mvn -B package -DskipTests` | **ÉXITO** (`backend-1.0.0.jar`) | Compilación `--release 17` y empaquetado Spring Boot 4.2.0. |
| **Frontend Vitest** | `npm.cmd test` | **7 / 7 PASADAS** (2 archivos) | `progress.test.ts` (3 pruebas) y `reports.test.js` (4 pruebas cubriendo los 5 reportes RF07 en Excel y PDF). |
| **Frontend Build** | `npm.cmd run build` | **ÉXITO** (`tsc --noEmit && vite build`) | Verificación de tipos TS + bundle de producción en `frontend/dist/`. |
| **Validación de scripts** | PowerShell AST + `javac --release 17` | **ÉXITO** | `PromoverAdmin.ps1`, `PromoteAdminTool.java`, `ProbarConcurrencia.ps1`, `PruebaConcurrenciaTiDB.java`. |
| **Integración real TiDB** | Arranque `Iniciar.ps1` + consultas HTTP | **ÉXITO** | Hibernate `ddl-auto=validate` OK en `capacitacion_db` (`8.0.11-TiDB-v8.5.3-serverless`, `sslMode=VERIFY_IDENTITY`), `GET /api/offerings` = `HTTP 200` (3 cursos reales), CORS `http://localhost:4444`, cabeceras `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Permissions-Policy`, `GET /api/admin/reports/top-courses` sin sesión = `HTTP 401`. |
| **Auditoría visual UI** | `impeccable detect` (commit `cd1cc26`) | **0 hallazgos** | Revisado en `375px`, `768px`, `1024px`, `1440px` y `1920px` (modo claro y oscuro). |

---

## 2. Casos de prueba verificados (RF01–RF08)

| ID | Requerimiento | Caso de prueba | Entrada / Acción | Resultado esperado y obtenido |
| --- | --- | --- | --- | --- |
| **CP-01** | RF08 | Acceso sin sesión a rutas protegidas | `GET /api/me`, `GET /api/admin/reports/top-courses` | `401 Unauthorized` + cabeceras `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`. **OK** |
| **CP-02** | RF08 | Protección CSRF en escritura | `POST /api/register` sin `X-XSRF-TOKEN` | `403 Forbidden`. **OK** |
| **CP-03** | RF08 | Prevención de escalamiento de privilegios | `POST /api/register` enviando `"role":"ADMIN"` | Cuenta creada con `"role":"STUDENT"` (`200`). **OK** |
| **CP-04** | RF08 | Restricción de rutas administrativas | `STUDENT` llama `/api/admin/users`, `/participants`, `/enrollments` y los 5 `/admin/reports/*` | `403 Forbidden` en todos. **OK** |
| **CP-05** | RF08 | Rate limiting en login | 16 intentos fallidos consecutivos en `POST /api/login` | Primeros 15 -> `401`; intento 16 -> `429 Too Many Requests`. **OK** |
| **CP-06** | RF01 | Validación de DNI y fecha de nacimiento futura | `POST /api/participant` con `{}` y con `nacimiento: 2099-05-05` | `400 Bad Request`. **OK** |
| **CP-07** | RF01 | Alta, duplicado y actualización propia de ficha | `POST /api/participant` (2 veces) + `PUT /api/participant` | `200`, `409 Conflict`, `200` reflejado en `GET /api/participant`. **OK** |
| **CP-08** | RF02 | DNI inválido y proveedor deshabilitado | `POST /api/participant/dni` con `"123"` y `"12345678"` | `400` y `503 Service Unavailable`. **OK** |
| **CP-09** | RF02 | Contrato del adaptador `IdentityService` | `MockRestServiceServer` (`404`, `429`, `500->502`, DNI distinto `->502`, `200`, throttle `429`) | Mapeo exacto en 3/3 pruebas unitarias. **OK** |
| **CP-10** | RF03 / RF06 | Alta, estados `CERRADO`/`FINALIZADO` y validación de fechas | `POST/PUT /api/admin/offerings` con `fin < inicio`, `INACTIVO` directo, `CERRADO`, `FINALIZADO` | `400` en fechas inválidas e `INACTIVO` directo; `409` al inscribirse en `CERRADO` o `FINALIZADO`. **OK** |
| **CP-11** | RF06 | Eliminación lógica y transiciones | `DELETE /api/admin/offerings/{id}`, intento `INACTIVO -> DISPONIBLE` y consulta catálogo público | `200` (pasa a `INACTIVO`), doble delete `409`, salto directo a `DISPONIBLE` `409`, oculto en catálogo público `GET /api/offerings`. **OK** |
| **CP-12** | RF04 | Inscripción válida, duplicada y sin vacantes | Inscripción a curso con capacidad 1, repetición y segundo participante | `200` con `codigo` UUID, `409` duplicado, `409` sin vacantes. **OK** |
| **CP-13** | RF04 / RF05 | Anulación, liberación de vacante y reinscripción | `PUT /api/admin/enrollments/{id}/cancel` (x2) + `PUT /api/offerings/1/enrollment` | `200`, `409` al repetir anulación, vacante disponible pasa a `1`, reinscripción `200` con nuevo código único. **OK** |
| **CP-14** | RF05 | Filtro de participantes por curso | `GET /api/admin/participants?cursoId=1` y `?cursoId=2` | Retorna solo los inscritos en el curso indicado. **OK** |
| **CP-15** | RF07 | Los 5 reportes REST + validación de rango | 5 endpoints `/api/admin/reports/*` + `desde > hasta` | `200` con datos consistentes y sin DNI en reporte general; `400` en rango invertido. **OK** |
| **CP-16** | RF07 | Exportación Excel y PDF de los 5 reportes | `reports.test.js` (ExcelJS + jsPDF) | `.xlsx` legible con hoja `Resumen`, fila `TOTALES` y sin fórmulas (`=1+1` almacenado como texto); `.pdf` válido `%PDF-...%%EOF`. **OK** |
| **CP-17** | RF04 | Concurrencia simultánea por última vacante (H2) | 2 hilos con `CyclicBarrier(2)` sobre curso con capacidad 1 | Resultados ordenados `[200, 409]`. **OK (entorno H2)** |

---

## 3. Pruebas pendientes de entorno/autorización externa

1. **Concurrencia real sobre motor TiDB / MySQL aislado:**  
   Las pruebas en H2 verifican la lógica de bloqueo pesimista, pero no sustituyen una prueba sobre el motor real. Se implementó y compiló la herramienta aislada [`ProbarConcurrencia.ps1`](../ProbarConcurrencia.ps1) + [`PruebaConcurrenciaTiDB.java`](../backend/scripts/PruebaConcurrenciaTiDB.java), que **bloquea automáticamente cualquier ejecución contra `capacitacion_db`**. Para ejecutarla una vez autorizada una base aislada (`capacitacion_test` o MySQL local):
   ```powershell
   .\ProbarConcurrencia.ps1 -TestDbName "capacitacion_test"
   ```
2. **Consulta real de DNI con proveedor autorizado (RF02):**  
   Pendiente hasta contar con credenciales oficiales (`DNI_API_URL`, `DNI_API_TOKEN`, `DNI_API_ENABLED=true`).
3. **Verificación UI del panel administrativo con sesión real en `capacitacion_db`:**  
   Pendiente de autorización para promover la primera cuenta `ADMIN` mediante `PromoverAdmin.ps1` (ya validada completamente en `ApiTest`).
