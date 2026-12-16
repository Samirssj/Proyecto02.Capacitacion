# Capacitación — Sistema Web de Registro e Inscripción Institucional

> **Proyecto 02 · Semana 17 · Arquitectura de Software**  
> Plataforma web institucional de registro de participantes, consulta de identidad por DNI (adaptador preparado), catálogo de cursos, inscripción con control de vacantes y concurrencia, gestión administrativa y generación de cinco reportes oficiales exportables a Excel (`.xlsx`) y PDF (`.pdf`).

![Vista principal en modo oscuro](docs/evidencias/01-inicio-oscuro.png)

---

## 1. Tecnologías y Arquitectura

- **Frontend:** React 19, Vite 7, JavaScript (`.js`/`.jsx`) y TypeScript (`.ts`/`.tsx`), Motion (`motion/react`), Lucide React, Axios, ExcelJS, jsPDF + AutoTable, Vitest.
- **Backend:** Java 17 (`--release 17`), Spring Boot 4.2.0, Spring Security, Spring Data JPA / Hibernate (`ddl-auto=validate`), Spring JDBC (`JdbcTemplate`), Bean Validation, JUnit 5.
- **Base de datos:** TiDB Cloud Serverless (`8.0.11-TiDB-v8.5.3-serverless`, compatible con el protocolo MySQL) sobre TLS obligatorio (`sslMode=VERIFY_IDENTITY`) y truststore `PKCS12` (`ISRG Root X1`).
- **Identidad visual:** Estética monocromática contemporánea inspirada en OpenLMS (`#111113` oscuro / `#F5F5F7` claro) con acentos estratégicos Electric Blue (`#0040FF`), Glassmorphism, Liquid Glass, Light Glass, Motion Design, portadas WebP locales y accesibilidad WCAG 2.2 AA (`prefers-reduced-motion`).

> **Nota de transparencia académica:** TiDB Cloud es una base de datos SQL distribuida compatible con MySQL, no MySQL Server. En el backend, las tablas de plataforma (`cap_account`, `cap_course`, `cap_lesson`, `cap_enrollment`, `cap_progress`) se gestionan con Spring Data JPA / Hibernate y las tablas institucionales (`participante`, `curso`, `inscripcion`) con Spring JDBC (`InstitutionRepo`) dentro de transacciones `@Transactional` con bloqueo `SELECT ... FOR UPDATE`.

---

## 2. Requerimientos Funcionales (RF01–RF08)

| Código | Funcionalidad | Estado |
| --- | --- | --- |
| **RF01** | Registro y edición de ficha de participantes (validaciones estrictas, unicidad de DNI, aislamiento por cuenta) | Implementado y verificado |
| **RF02** | Consulta asistida de DNI (`IdentityService` contrato ApiPeruDev: `DNI_API_ENABLED`, `DNI_API_URL`, `DNI_API_TOKEN`, botón `Consultar`, autorización del titular, límites por IP/cuenta, manejo `400`/`401`/`404`/`422`/`429`/`502`/`503`) | Adaptador completo (4 pruebas simuladas) — Pendiente de consulta real autorizada |
| **RF03** | Catálogo público de cursos desde TiDB Cloud con portadas WebP, búsqueda, modalidad, vacantes y estados | Implementado y verificado |
| **RF04** | Inscripciones con control de vacantes, unicidad, código UUID, anulación, reinscripción y bloqueo pesimista `FOR UPDATE` (concurrencia `[200, 409]` verificada en TiDB `capacitacion_test`) | Implementado y verificado |
| **RF05** | Administración de participantes (búsqueda, filtro por curso, consulta, edición y anulación de inscripciones) | Implementado y verificado |
| **RF06** | Administración de cursos (CRUD, estados `DISPONIBLE`/`CERRADO`/`FINALIZADO`, eliminación lógica `INACTIVO` preservando historial) | Implementado y verificado |
| **RF07** | Cinco reportes oficiales exportables a Excel (`.xlsx` sin fórmulas) y PDF (`.pdf`) con totales, filtros, fechas `es-PE` y sin DNI | Implementado y verificado |
| **RF08** | Autenticación y autorización (`BCrypt`, JWT en cookie `HttpOnly` + `SameSite=Strict`, CSRF, rate limiting `429`, cabeceras HTTP, `PromoverAdmin.ps1`) | Implementado y verificado |

---

## 3. Instalación y Ejecución Local (Windows / PowerShell)

### Requisitos previos
- JDK 17+ (`JAVA_HOME` configurado)
- Apache Maven 3.9+
- Node.js 24 LTS y `npm`

### 1) Configuración inicial TLS y secretos (una sola vez en equipo nuevo)
```powershell
.\Preparar.ps1 -CA "$HOME\Downloads\isrgrootx1.pem"
```
Genera `tidb.p12` (validando la huella SHA-256 de `ISRG Root X1`), crea `.env` a partir de `.env.example` y cifra los secretos localmente con Windows DPAPI en `.env.local.secrets`. **Nunca subas `.env`, `.env.local.secrets` ni `tidb.p12` a Git.**

### 2) Levantar Backend (puerto 8080)
```powershell
$env:FRONTEND_ORIGIN = "http://localhost:4444"
.\Iniciar.ps1
```

### 3) Levantar Frontend (puerto 4444 — deja libre el 5173)
```powershell
Set-Location .\frontend
npm.cmd ci
.\node_modules\.bin\vite.cmd --port 4444 --strictPort
```
Abrir `http://localhost:4444` (modo claro y oscuro disponibles desde el header flotante).

### 4) Promoción segura de administrador (sin contraseñas predeterminadas)
```powershell
.\PromoverAdmin.ps1 -Email "usuario@institucion.edu.pe" -DryRun
.\PromoverAdmin.ps1 -Email "usuario@institucion.edu.pe"
```

---

## 4. Pruebas y Compilación

```powershell
# Backend (JUnit 5 + empaquetado JAR ejecutable)
Set-Location .\backend
mvn test
mvn package -DskipTests

# Frontend (Vitest + TypeScript + bundle Vite)
Set-Location ..\frontend
npm.cmd test
npm.cmd run build

# Prueba aislada de concurrencia en TiDB/MySQL (bloqueada contra capacitacion_db)
Set-Location ..
.\ProbarConcurrencia.ps1 -TestDbName "capacitacion_test"
```

---

## 5. Documentación Académica y Evidencias (`docs/`)

| Documento | Contenido |
| --- | --- |
| [docs/01-especificacion-requerimientos.md](docs/01-especificacion-requerimientos.md) | Especificación RF01–RF08, RNF01–RNF08 y matriz de trazabilidad |
| [docs/02-diagrama-casos-uso.md](docs/02-diagrama-casos-uso.md) | Diagrama de casos de uso UML (Mermaid) |
| [docs/03-diagrama-clases.md](docs/03-diagrama-clases.md) | Diagrama de clases UML del backend real |
| [docs/04-arquitectura-capas.md](docs/04-arquitectura-capas.md) | Arquitectura en capas y tabla de transparencia tecnológica |
| [docs/05-modelo-entidad-relacion.md](docs/05-modelo-entidad-relacion.md) | Modelo entidad-relación de las 9 tablas reales |
| [docs/06-base-datos-y-diccionario.md](docs/06-base-datos-y-diccionario.md) | Diccionario de datos, migraciones V1/V2 y TiDB vs MySQL Server |
| [docs/07-api-rest.md](docs/07-api-rest.md) | Contrato completo de endpoints REST, roles y CSRF |
| [docs/08-integracion-dni-rf02.md](docs/08-integracion-dni-rf02.md) | Guía de integración segura de proveedor autorizado de DNI (RF02) |
| [docs/09-manual-tecnico-y-despliegue.md](docs/09-manual-tecnico-y-despliegue.md) | Manual técnico, TLS PKCS12 y `PromoverAdmin.ps1` |
| [docs/10-manual-usuario.md](docs/10-manual-usuario.md) | Manual de usuario (Participante y Administrador) |
| [docs/11-plan-y-evidencias-pruebas.md](docs/11-plan-y-evidencias-pruebas.md) | Plan y evidencias reales de pruebas funcionales, seguridad y concurrencia |
| [docs/12-propuesta-carga-portadas.md](docs/12-propuesta-carga-portadas.md) | Propuesta técnica para carga administrativa de portadas (`V3`) |
| [docs/13-plan-despliegue.md](docs/13-plan-despliegue.md) | Plan de despliegue en producción (Hostinger VPS Ubuntu + Nginx + systemd + TiDB Cloud) |
| [deploy/README-DESPLIEGUE-VPS.md](deploy/README-DESPLIEGUE-VPS.md) | Archivos Nginx, systemd, `backend.env.example` y guía Ubuntu para `capacitacion.openlms.tech` |
| [docs/design-system.md](docs/design-system.md) | Sistema de diseño monocromático OpenLMS + Electric Blue `#0040FF` y licencias |
| [docs/evidencias/](docs/evidencias/) | Capturas reales de escritorio/móvil, panel administrativo y muestras `.xlsx`/`.pdf` (datos ficticios) |
