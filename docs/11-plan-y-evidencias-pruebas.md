# Plan y Evidencias de Pruebas Funcionales y de Integración

> Todos los resultados registrados en este documento corresponden a ejecuciones reales realizadas sobre el código actual y sobre TiDB Cloud (`8.0.11-TiDB-v8.5.3-serverless`). Los datos personales y credenciales se encuentran ocultos por seguridad.

---

## 1. Resumen de ejecución de pruebas automatizadas y reales

| Suite / Verificación | Comando / Procedimiento ejecutado | Resultado real | Cobertura principal |
| --- | --- | --- | --- |
| **Backend JUnit 5** | `mvn test` | **6 / 6 PASADAS** (`BUILD SUCCESS`) | `ApiTest` (2 pruebas: flujo integral RF01–RF08 + cookies aisladas `cap_session`/`cap_xsrf` + seguridad + concurrencia H2 + validación estricta de celular peruano `^9[0-9]{8}$` en alta, edición propia y edición admin) e `IdentityServiceTest` (4 pruebas con proveedor simulado ApiPeruDev). |
| **Backend Build JAR** | `mvn -B package -DskipTests` | **ÉXITO** (`backend-1.0.0.jar`) | Compilación `--release 17` y empaquetado Spring Boot 4.2.0. |
| **Frontend Vitest** | `npm.cmd test` | **14 / 14 PASADAS** (5 archivos) | `progress.test.ts` (3), `phoneValidation.test.ts` (5 pruebas cubriendo `^9[0-9]{8}$`: válidos, inicio distinto de 9, letras/símbolos, >9 dígitos sin truncar, incompletos y vacíos), `CourseCover.test.ts` (1), `AnimatedIcon.test.ts` (1) y `reports.test.js` (4 pruebas cubriendo los 5 reportes RF07 en Excel y PDF). |
| **Frontend Build** | `npm.cmd run build` | **ÉXITO** (`tsc --noEmit && vite build`, `0` menciones `localhost:8080`) | Verificación de tipos TS + bundle de producción con rutas relativas `/api` en `frontend/dist/`. |
| **Promoción primer ADMIN (RF08)** | `.\PromoverAdmin.ps1` sobre cuenta autorizada ID `1` (`s***@gmail.com`) | **ÉXITO** (`STUDENT -> ADMIN`) | `revision: 1 -> 2`, `version: 1 -> 2`, hash `BCrypt` (60 chars) conservado intacto, única cuenta modificada en `capacitacion_db`. |
| **Concurrencia real TiDB — Nivel SQL** | `.\ProbarConcurrencia.ps1 -TestDbName "capacitacion_test"` | **ÉXITO** (`[200, 409]`, `1` activa) | Bloqueo pesimista `SELECT ... FOR UPDATE` en `8.0.11-TiDB-v8.5.3-serverless` (`TLS_AES_128_GCM_SHA256`), 0 sobrecupo, filas temporales limpiadas, `capacitacion_test` conservada. |
| **Concurrencia real TiDB — Nivel REST E2E** | `backend-1.0.0.jar` (puerto temporal `8099` sobre `capacitacion_test`) + 2 hilos HTTP simultáneos `PUT /api/offerings/{id}/enrollment` | **ÉXITO** (`[200, 409]`, `1` activa, `5/5` reportes) | Hibernate `ddl-auto=validate` OK, `STUDENT -> 403`, revocación JWT `-> 401`, concurrencia HTTP real `[200, 409]`, `active_count=1`, `disponibles=0`, los 5 `/api/admin/reports/*` = `200`, limpieza temporal OK. |
| **Integración en vivo (`capacitacion_db`)** | `Iniciar.ps1` + consultas HTTP | **ÉXITO** | `ddl-auto=validate` OK, `GET /api/offerings` = `HTTP 200` (3 cursos reales), CORS `http://localhost:4444`, cabeceras `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Permissions-Policy`, `/api/admin/reports/top-courses` sin sesión = `HTTP 401`. |
| **Auditoría visual UI** | `impeccable detect frontend/src --json` | **0 hallazgos (`[]`)** | Identidad monocromática OpenLMS + Motion Design verificados en `http://localhost:4444/`. |

---

## 2. Evidencia de promoción administrativa segura (RF08)

Ejecutada con autorización expresa del propietario mediante `PromoverAdmin.ps1` (conexión TLS `sslMode=VERIFY_IDENTITY` + almacén `PKCS12`):

- **Base destino:** `capacitacion_db` (tabla `cap_account`, exclusivamente `id = 1`).
- **Cuenta autorizada:** `ID = 1` · Correo oculto `s***@gmail.com`.
- **Antes:** `role = STUDENT`, `revision = 1`, `version = 1`.
- **Después:** `role = ADMIN`, `revision = 2`, `version = 2`.
- **Integridad comprobada (solo lectura):**
  - `CAP_ACCOUNT_TOTAL = 1`, `CAP_ACCOUNT_ADMINS = 1` (ningún otro usuario afectado).
  - `ID1_BCRYPT_PRESERVED = true` (hash BCrypt de 60 caracteres intacto; nunca impreso).
  - `CAPACITACION_DB_CURSOS = 3`, `PARTICIPANTES = 0`, `INSCRIPCIONES = 0` (sin alteraciones adicionales).
  - Sesiones JWT emitidas con `revision = 1` quedan revocadas automáticamente (`401`), exigiendo nuevo inicio de sesión en `http://localhost:4444/ingreso`.

---

## 3. Evidencia de prueba de concurrencia real en TiDB Cloud (`capacitacion_test`)

Se creó la base de datos aislada `capacitacion_test` (8 tablas: `V1__platform.sql`, `participante`, `curso`, `inscripcion`, `V2__institution.sql`) sobre TiDB Cloud (`8.0.11-TiDB-v8.5.3-serverless`, cifrado `TLS_AES_128_GCM_SHA256`, `sslMode=VERIFY_IDENTITY`), **conservándola al finalizar** para futuras verificaciones y sin tocar `capacitacion_db`.

### 3.1 Nivel SQL directo (`ProbarConcurrencia.ps1 -TestDbName "capacitacion_test"`)
- **Alcance:** Valida el patrón transaccional pesimista (`SELECT ... FOR UPDATE` en `curso` e `inscripcion` + `INSERT INTO inscripcion`) con 2 conexiones JDBC simultáneas sincronizadas mediante `CyclicBarrier(2)` sobre un curso ficticio de `capacidad = 1`.
- **Resultado real:**
  - `Motor conectado: 8.0.11-TiDB-v8.5.3-serverless`
  - `Resultados HTTP equivalentes: [200, 409]`
  - `Inscripciones activas finales para curso de prueba (capacidad=1): 1` (**0 sobrecupo**)
  - Limpieza automática de filas temporales verificada.

### 3.2 Nivel servicio y endpoint REST real (`PUT /api/offerings/{id}/enrollment`)
- **Alcance:** Valida la pila completa Spring Boot (`backend-1.0.0.jar` en puerto temporal `8099`, `DB_NAME=capacitacion_test`, `ddl-auto=validate`, Spring Security + CSRF + JWT + `InstitutionApi` + `InstitutionService` + `InstitutionRepo` + TiDB Cloud).
- **Resultado real:**
  - `SPRING_BOOT_8099_DDL_VALIDATE=OK (capacitacion_test)`
  - `E2E_STUDENT_ADMIN_BLOCK=403` (protección real de rutas administrativas frente a `STUDENT`)
  - `E2E_JWT_REVOCATION_ON_PROMOTE=401` (revocación inmediata del JWT previo al subir `revision`)
  - `E2E_HTTP_CONCURRENCY_STATUSES=[200, 409]` (2 peticiones HTTP `PUT` simultáneas por 1 única vacante)
  - `E2E_ACTIVE_ENROLLMENTS=1` (exactamente 1 inscripción `ACTIVA` en TiDB; `available-seats` reportó `"disponibles":0`, 0 sobrecupo)
  - `E2E_TIDB_REPORTS_VERIFIED=5/5` (los cinco endpoints `/api/admin/reports/*` respondieron `HTTP 200` contra TiDB Cloud)
  - `E2E_TEMP_CLEANUP=OK` (solo filas temporales eliminadas; `capacitacion_db` verificada intacta).

---

## 4. Casos de prueba verificados (RF01–RF08)

| ID | Requerimiento | Caso de prueba | Entrada / Acción | Resultado real obtenido |
| --- | --- | --- | --- | --- |
| **CP-01** | RF08 | Acceso sin sesión a rutas protegidas | `GET /api/me`, `GET /api/admin/reports/top-courses` | `401 Unauthorized` + cabeceras `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`. **OK** |
| **CP-02** | RF08 | Protección CSRF en escritura | `POST /api/register` sin `X-XSRF-TOKEN` | `403 Forbidden`. **OK** |
| **CP-03** | RF08 | Prevención de escalamiento de privilegios | `POST /api/register` enviando `"role":"ADMIN"` | Cuenta creada con `"role":"STUDENT"` (`200`). **OK** |
| **CP-04** | RF08 | Restricción de rutas administrativas | `STUDENT` llama `/api/admin/users`, `/participants`, `/enrollments` y los 5 `/admin/reports/*` | `403 Forbidden` (verificado en H2 y en TiDB `capacitacion_test`). **OK** |
| **CP-05** | RF08 | Rate limiting en login | 16 intentos fallidos consecutivos en `POST /api/login` | Primeros 15 -> `401`; intento 16 -> `429 Too Many Requests`. **OK** |
| **CP-06** | RF01 | Validación de DNI, celular peruano y fecha de nacimiento futura | `POST /api/participant` con `{}`, `nacimiento: 2099-05-05` y celulares inválidos (`""`, `"   "`, `"812345678"`, `"123456789"`, `"91234567"`, `"9123456789"`, `"91234abcd"`, `"987-654-321"`, `"+51987654321"`) | `400 Bad Request` con mensaje `Datos erróneos. El celular debe comenzar por 9 y contener exactamente 9 dígitos.` (o campo obligatorio si está vacío); ningún registro inválido persistido en BD. **OK** |
| **CP-07** | RF01 | Alta, duplicado y actualización propia de ficha | `POST /api/participant` (2 veces) + `PUT /api/participant` (celular válido `912345678` e inválidos rechazados `400`) | `200`, `409 Conflict`, `200` reflejado en `GET /api/participant`; en edición propia y administrativa (`PUT /api/admin/participants/{id}`), cualquier celular inválido devuelve `400` sin sobrescribir la BD. **OK** |
| **CP-08** | RF02 | Consulta sin autenticación, sin consentimiento, DNI inválido, proveedor deshabilitado y bloqueado tras registro | `POST /api/participant/dni` (`401`, `consent=false`->`400`, `"123"`->`400`, `503` deshabilitado, `409` si ya existe ficha) | Todos los códigos HTTP verificados y registro manual alternativo `200`. **OK** |
| **CP-09** | RF02 | Contrato ApiPeruDev con proveedor simulado (`MockRestServiceServer`) | Respuesta oficial `success:true` + `apellido_paterno`/`apellido_materno`, `404`, `success:false`, `401->503` sin token, `422->400`, `429`, `500->502`, JSON roto, DNI distinto, límites por cuenta e IP | 4/4 pruebas unitarias pasadas (proveedor simulado; consulta real pendiente). **OK** |
| **CP-10** | RF03 / RF06 | Alta, estados `CERRADO`/`FINALIZADO` y validación de fechas | `POST/PUT /api/admin/offerings` con `fin < inicio`, `INACTIVO` directo, `CERRADO`, `FINALIZADO` | `400` en fechas inválidas e `INACTIVO` directo; `409` al inscribirse en `CERRADO` o `FINALIZADO`. **OK** |
| **CP-11** | RF06 | Eliminación lógica y transiciones | `DELETE /api/admin/offerings/{id}`, intento `INACTIVO -> DISPONIBLE` y consulta catálogo público | `200` (`INACTIVO`), doble delete `409`, salto directo a `DISPONIBLE` `409`, oculto en catálogo público. **OK** |
| **CP-12** | RF04 | Inscripción válida, duplicada y sin vacantes | Inscripción a curso con capacidad 1, repetición y segundo participante | `200` con `codigo` UUID, `409` duplicado, `409` sin vacantes. **OK** |
| **CP-13** | RF04 / RF05 | Anulación, liberación de vacante y reinscripción | `PUT /api/admin/enrollments/{id}/cancel` (x2) + `PUT /api/offerings/1/enrollment` | `200`, `409` al repetir anulación, vacante disponible pasa a `1`, reinscripción `200` con nuevo código único. **OK** |
| **CP-14** | RF05 | Filtro de participantes por curso | `GET /api/admin/participants?cursoId=1` y `?cursoId=2` | Retorna solo los inscritos en el curso indicado. **OK** |
| **CP-15** | RF07 | Los 5 reportes REST + validación de rango | 5 endpoints `/api/admin/reports/*` + `desde > hasta` | `200` en H2 y en TiDB Cloud (`capacitacion_test`), sin DNI en reporte general; `400` en rango invertido. **OK** |
| **CP-16** | RF07 | Exportación Excel y PDF de los 5 reportes | `reports.test.js` (ExcelJS + jsPDF) | `.xlsx` legible con hoja `Resumen`, fila `TOTALES` y sin fórmulas (`=1+1` como texto); `.pdf` válido `%PDF-...%%EOF`. **OK** |
| **CP-17** | RF04 | Concurrencia simultánea por última vacante | H2 (`ApiTest`) + TiDB Cloud `capacitacion_test` (SQL `ProbarConcurrencia.ps1` y HTTP E2E `PUT /api/offerings/{id}/enrollment`) | `[200, 409]` y exactamente `1` inscripción activa en todos los entornos (0 sobrecupo). **OK** |
| **CP-18** | RF01 / RF04 | Validación estricta de celular peruano (`^9[0-9]{8}$`) en ficha previa a inscripción y edición | `phoneValidation.test.ts` (5 casos React) + `ApiTest.peruvianPhoneValidationAcrossCreateSelfUpdateAndAdminUpdate` (alta `POST /api/participant`, edición propia `PUT /api/participant`, edición admin `PUT /api/admin/participants/{id}`) | Frontend detecta inmediatamente letras/símbolos/dígito inicial ≠ 9/>9 dígitos sin truncar y valida longitud al salir/guardar; Backend rechaza todo celular inválido con `400` y garantiza que solo participantes con ficha y celular válidos completen el flujo de inscripción RF04. **OK** |

---

## 5. Evidencias visuales y archivos de muestra (`docs/evidencias/`)

Generadas en navegador real (Chrome headless sobre entorno aislado `capacitacion_test` con datos 100% ficticios, `CONSOLE_ERRORS = []`, desbordamiento móvil `375px = 0px`, `STUDENT_SEES_ADMIN_LINK = false`, y los 5 reportes verificados con `hasTotals = true`):

| Archivo | Evidencia cubierta |
| --- | --- |
| [01-inicio-oscuro.png](evidencias/01-inicio-oscuro.png) | Página principal en modo oscuro (`#111113`), hero 3D interactivo, header flotante y catálogo con portadas WebP |
| [02-inicio-claro.png](evidencias/02-inicio-claro.png) | Página principal en modo claro (`#F5F5F7`) y tarjetas con acento Electric Blue `#0040FF` |
| [03-catalogo-movil-375.png](evidencias/03-catalogo-movil-375.png) | Vista responsive móvil (`375px`, 0 px de desbordamiento horizontal) |
| [04-inicio-sesion.png](evidencias/04-inicio-sesion.png) | Pantalla de inicio de sesión (`/ingreso`) |
| [05-panel-participante-inscripcion.png](evidencias/05-panel-participante-inscripcion.png) | Panel del participante (`Mis cursos`) e inscripción confirmada con constancia UUID |
| [06-perfil-participante.png](evidencias/06-perfil-participante.png) | Ficha personal del participante (`/panel/perfil`, DNI parcialmente enmascarado) |
| [07-admin-cursos.png](evidencias/07-admin-cursos.png) | Panel administrativo — Gestión de cursos (`CUR001`–`CUR003`) |
| [08-admin-participantes.png](evidencias/08-admin-participantes.png) | Panel administrativo — Gestión de participantes, buscador y filtro por curso |
| [09-admin-inscripciones.png](evidencias/09-admin-inscripciones.png) | Panel administrativo — Gestión de inscripciones y acción `Anular` |
| [10-admin-reportes-vacantes.png](evidencias/10-admin-reportes-vacantes.png) | Panel administrativo — Selector de los 5 reportes RF07, tabla y fila `TOTALES` |
| [muestra-reporte-vacantes.xlsx](evidencias/muestra-reporte-vacantes.xlsx) | Archivo Excel real exportado (7,955 bytes, sin fórmulas, hoja `Resumen`, datos ficticios) |
| [muestra-reporte-vacantes.pdf](evidencias/muestra-reporte-vacantes.pdf) | Archivo PDF real exportado (13,574 bytes, `%PDF-1.3`, cabecera y `TOTALES`, datos ficticios) |

---

## 6. Verificaciones pendientes

1. **Consulta real de DNI con proveedor autorizado (RF02):** Pendiente hasta contar con credenciales oficiales (`DNI_API_URL`, `DNI_API_TOKEN`, `DNI_API_ENABLED=true`).
2. **Publicación en repositorio remoto GitHub (Entregable 14):** Repositorio local limpio y auditado sin secretos; pendiente de URL y autorización explícita para `git push`.
