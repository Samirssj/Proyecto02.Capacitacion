# Plan de Despliegue en Producción — Plataforma Capacitación

> **Estado:** Plan técnico listo para ejecución cuando el propietario autorice contratar o provisionar los servicios. No se han publicado servicios ni modificado credenciales de producción.

---

## 1. Arquitectura de despliegue recomendada

```mermaid
flowchart LR
    User(["Navegador Web\n(Escritorio / Móvil)"])
    Vercel["Frontend SPA (Vercel)\nhttps://capacitacion.tu-dominio.edu.pe\nRewrite /api/* -> Backend"]
    Backend["Backend Spring Boot 4.2 (Java 17)\nRender / Railway / Fly.io\nbackend-1.0.0.jar (HTTPS)"]
    TiDB[("TiDB Cloud Serverless\ncapacitacion_db\nTLS VERIFY_IDENTITY + PKCS12")]
    Storage[("Almacenamiento Objetos\nCloudflare R2 / S3\n(Portadas futuras V3)")]
    DNI["Proveedor DNI Autorizado\n(HTTPS Bearer · Opcional)"]

    User -- "HTTPS (Same-Site)" --> Vercel
    Vercel -- "Proxy /api/* o HTTPS API" --> Backend
    Backend -- "TLS 1.3 (ISRG Root X1)" --> TiDB
    Backend -. "HTTPS si V3" .-> Storage
    Backend -. "HTTPS si DNI_API_ENABLED=true" .-> DNI
```

---

## 2. Frontend React en Vercel

- **Raíz del proyecto:** `frontend/`
- **Comando de build:** `npm run build` (`tsc --noEmit && vite build`)
- **Directorio de salida:** `dist`
- **Reescritura SPA y estrategia Same-Site para cookies (`vercel.json` propuesto):**
  - Debido a que `Sessions.java` emite la cookie JWT con **`HttpOnly` + `SameSite=Strict`** y Spring Security protege escrituras con cookie **`XSRF-TOKEN`**, desplegar frontend y backend en dominios distintos (`app.vercel.app` vs `api.onrender.com`) bloquearía las cookies `SameSite=Strict` en navegadores modernos.
  - **Solución recomendada (sin debilitar `SameSite=Strict`):** configurar un **rewrite en Vercel** (`/api/:path*` -> `https://<backend-host>/api/:path*`) o publicar ambos bajo el mismo dominio raíz (`capacitacion.edu.pe` y proxy `/api`), manteniendo `VITE_API_URL=/api`.
  - Fallback SPA: todas las rutas no `/api/*` redirigen a `/index.html`.

---

## 3. Backend Spring Boot (Java 17)

- **Plataformas compatibles:** Railway, Render (Web Service Docker con `eclipse-temurin:17-jre-alpine`), Fly.io o Google Cloud Run.
- **Artefacto:** `backend/target/backend-1.0.0.jar` (verificado con `mvn package`).
- **Health check:** `GET /api/offerings` (`HTTP 200`).
- **Variables de entorno obligatorias en el proveedor cloud (nunca en Git):**

| Variable | Valor en producción |
| --- | --- |
| `DB_HOST` | `gateway01.ap-northeast-1.prod.aws.tidbcloud.com` |
| `DB_PORT` | `4000` |
| `DB_NAME` | `capacitacion_db` |
| `DB_USER` | Usuario dedicado con permisos mínimos sobre `capacitacion_db` (evitar `root` en producción) |
| `TIDB_PASSWORD` | Secreto gestionado por el vault del proveedor |
| `TIDB_TRUSTSTORE_URL` | `file:///app/certs/tidb.p12` (montado como secreto o generado en build desde `ISRG Root X1` verificado por SHA-256) |
| `TIDB_TRUSTSTORE_PASSWORD` | Secreto independiente del almacén PKCS12 |
| `JWT_SECRET` | Secreto aleatorio >= 48 bytes Base64 |
| `FRONTEND_ORIGIN` | `https://capacitacion.tu-dominio.edu.pe` (origen HTTPS exacto) |
| `COOKIE_SECURE` | `true` (obligatorio sobre HTTPS) |
| `DNI_API_ENABLED` | `false` (activar a `true` solo tras contratar proveedor autorizado) |
| `DNI_API_URL` | URL HTTPS del proveedor autorizado (cuando aplique) |
| `DNI_API_TOKEN` | Token Bearer del proveedor (en vault del proveedor) |

---

## 4. Seguridad, CORS, CSRF, imágenes y observabilidad

- **TLS extremo a extremo:** HTTPS obligatorio en Vercel y en el host del backend; TLS `VERIFY_IDENTITY` + PKCS12 (`fallbackToSystemTrustStore=false`) hacia TiDB Cloud.
- **CORS:** Restringido estrictamente a `FRONTEND_ORIGIN` con `allowCredentials=true` en `Security.java`.
- **CSRF:** Cookie `XSRF-TOKEN` + cabecera `X-XSRF-TOKEN` activa en toda operación de escritura (`POST`/`PUT`/`DELETE`).
- **Rate limiting:** Complementar `AuthRateLimiter` en memoria con límite perimetral en Cloudflare / Vercel Edge / Reverse Proxy (especialmente en `/api/login`, `/api/register` y `/api/participant/dni`).
- **Persistencia de imágenes:** Las portadas actuales (`/covers/*.webp`) se sirven estáticamente desde Vercel CDN; al habilitar carga administrativa (`V3`), migrar almacenamiento a Cloudflare R2 o Amazon S3.
- **Manejo de errores:** `server.error.include-message=never` ya activo; revisar logs estructurados de `Errors.java` sin registrar PII, tokens ni contraseñas.

---

## 5. Preservación del entorno local

En desarrollo local se mantienen intactos los puertos configurados:
- **Frontend:** `http://localhost:4444` (puerto `5173` libre).
- **Backend:** `http://localhost:8080` con `FRONTEND_ORIGIN=http://localhost:4444` y `COOKIE_SECURE=false`.
