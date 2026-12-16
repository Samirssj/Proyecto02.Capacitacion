# Carpeta de Entrega Académica — Proyecto 02 · Semana 17

**Curso:** Arquitectura de Software  
**Sistema:** Capacitación — Sistema Web de Registro e Inscripción de Participantes a Cursos de Capacitación Institucional  
**Estado de cierre:** Versión estable, documentada y verificada en pruebas locales y en TiDB Cloud (`capacitacion_test` / `capacitacion_db`). Pendientes externos declarados explícitamente: consulta real de DNI con proveedor autorizado (**RF02 / Entregable 9**) y publicación en GitHub (**Entregable 14**, lista para `git push` tras autorización).

---

## 1. Índice maestro de los 14 entregables oficiales

| # | Entregable oficial (PDF) | Documento fuente editable | Versión gráfica / Evidencia | Estado real |
| --- | --- | --- | --- | --- |
| 1 | Especificación de requerimientos + Matriz RF01–RF08 | [01-especificacion-requerimientos.md](../01-especificacion-requerimientos.md) | Matriz RF01–RF08 integrada | **Completo** |
| 2 | Diagrama de casos de uso UML | [02-diagrama-casos-uso.md](../02-diagrama-casos-uso.md) · [01-casos-de-uso.mmd](../diagramas/01-casos-de-uso.mmd) | [01-casos-de-uso.svg](../diagramas/01-casos-de-uso.svg) | **Completo y renderizado** |
| 3 | Diagrama de clases UML | [03-diagrama-clases.md](../03-diagrama-clases.md) · [02-diagrama-clases.mmd](../diagramas/02-diagrama-clases.mmd) | [02-diagrama-clases.svg](../diagramas/02-diagrama-clases.svg) | **Completo y renderizado** |
| 4 | Diagrama de arquitectura en capas | [04-arquitectura-capas.md](../04-arquitectura-capas.md) · [03-arquitectura-capas.mmd](../diagramas/03-arquitectura-capas.mmd) | [03-arquitectura-capas.svg](../diagramas/03-arquitectura-capas.svg) | **Completo y renderizado** |
| 5 | Modelo entidad-relación (9 tablas reales) | [05-modelo-entidad-relacion.md](../05-modelo-entidad-relacion.md) · [04-modelo-entidad-relacion.mmd](../diagramas/04-modelo-entidad-relacion.mmd) | [04-modelo-entidad-relacion.svg](../diagramas/04-modelo-entidad-relacion.svg) | **Completo y renderizado** |
| 6 | Base de datos implementada y diccionario de datos | [06-base-datos-y-diccionario.md](../06-base-datos-y-diccionario.md) | `V1__platform.sql`, `V2__institution.sql` | **Completo** |
| 7 | Código fuente del frontend React | `frontend/src/` + [vite.config.ts](../../frontend/vite.config.ts) (rutas `/api`) | `npm test` (9/9), `npm run build` OK (`0` `localhost:8080`) | **Completo** |
| 8 | Código fuente del backend Spring Boot | `backend/src/` + [application-prod.properties](../../backend/src/main/resources/application-prod.properties) + `deploy/` | `mvn test` (5/5), `backend-1.0.0.jar` OK | **Completo** |
| 9 | Integración funcional con API de identidad (RF02) | [08-integracion-dni-rf02.md](../08-integracion-dni-rf02.md) · [05-flujo-dni-rf02.mmd](../diagramas/05-flujo-dni-rf02.mmd) | [05-flujo-dni-rf02.svg](../diagramas/05-flujo-dni-rf02.svg) · `IdentityServiceTest` (4/4 simulado) | **Pendiente de consulta real autorizada (ApiPeruDev)** |
| 10 | Módulo administrativo de cursos y participantes | [07-api-rest.md](../07-api-rest.md) | [07-admin-cursos.png](../evidencias/07-admin-cursos.png), [08-admin-participantes.png](../evidencias/08-admin-participantes.png), [09-admin-inscripciones.png](../evidencias/09-admin-inscripciones.png) | **Completo** |
| 11 | Cinco reportes exportables a Excel y PDF | [11-plan-y-evidencias-pruebas.md](../11-plan-y-evidencias-pruebas.md) | [10-admin-reportes-vacantes.png](../evidencias/10-admin-reportes-vacantes.png), [muestra-reporte-vacantes.xlsx](../evidencias/muestra-reporte-vacantes.xlsx), [muestra-reporte-vacantes.pdf](../evidencias/muestra-reporte-vacantes.pdf) | **Completo** |
| 12 | Manual técnico, manual de usuario y despliegue VPS | [09-manual-tecnico-y-despliegue.md](../09-manual-tecnico-y-despliegue.md), [10-manual-usuario.md](../10-manual-usuario.md), [13-plan-despliegue.md](../13-plan-despliegue.md), [README-DESPLIEGUE-VPS.md](../../deploy/README-DESPLIEGUE-VPS.md) | [06-arquitectura-despliegue.svg](../diagramas/06-arquitectura-despliegue.svg) | **Completo** |
| 13 | Evidencias de pruebas funcionales y concurrencia | [11-plan-y-evidencias-pruebas.md](../11-plan-y-evidencias-pruebas.md) | [01–10 *.png](../evidencias/), concurrencia real `[200, 409]` en TiDB `capacitacion_test` | **Completo** |
| 14 | Código fuente publicado en repositorio GitHub | [README.md](../../README.md) + repositorio Git local auditado | 0 secretos rastreados | **Pendiente de URL y `git push` autorizado** |

---

## 2. Diferencias tecnológicas sujetas a confirmación del docente

Los siguientes aspectos implementados están documentados con total transparencia y **no se marcan como aprobados por el docente** hasta recibir su confirmación expresa:

1. **Base de datos:** Se utiliza **TiDB Cloud Serverless** (`8.0.11-TiDB-v8.5.3-serverless`, compatible con el protocolo y driver MySQL), no MySQL Server.
2. **Lenguaje frontend:** Coexistencia de **JavaScript (`.js`/`.jsx`)** en los módulos institucionales y **TypeScript (`.ts`/`.tsx`)** en el núcleo de plataforma sobre React 19 + Vite 7.
3. **Persistencia backend:** Uso combinado de **Spring Data JPA / Hibernate** (`cap_account`, `cap_course`, `cap_lesson`, `cap_enrollment`, `cap_progress` con `ddl-auto=validate`) y **Spring JDBC (`JdbcTemplate`)** en `InstitutionRepo` (`curso`, `participante`, `inscripcion` con bloqueo pesimista `SELECT ... FOR UPDATE`).

---

## 3. Documentos complementarios

- [Sistema de diseño y licencias de recursos visuales](../design-system.md)
- [Propuesta arquitectónica V3 para carga administrativa de portadas (no aplicada)](../12-propuesta-carga-portadas.md)
