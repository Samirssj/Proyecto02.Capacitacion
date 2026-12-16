# Plan de Despliegue en Producción — Hostinger VPS (Ubuntu + Nginx)

> **Estado:** Configuración preparada y lista para ejecución manual por el propietario. No se ha realizado conexión SSH ni despliegue automático sobre el VPS, y no se ha tocado `openlms.tech`.

---

## 1. Arquitectura de producción

```mermaid
flowchart LR
    User(["Navegador Web\n(Escritorio / Móvil)"])
    Nginx["Nginx (Hostinger VPS KVM 2 · Ubuntu)\nhttps://capacitacion.openlms.tech (TLS Let's Encrypt)\nEstáticos React (/var/www/capacitacion/dist)\nProxy /api/ -> 127.0.0.1:8090"]
    Backend["Spring Boot 4.2 (systemd · perfil prod)\n127.0.0.1:8090 (solo loopback)\ncap_session + cap_xsrf (host-only)"]
    TiDB[("TiDB Cloud Serverless\ncapacitacion_db\nTLS VERIFY_IDENTITY + tidb.p12")]
    DNI["ApiPeruDev (HTTPS Bearer)\nOpcional · DNI_API_ENABLED"]

    User -- "HTTPS 443" --> Nginx
    Nginx -- "HTTP 127.0.0.1:8090 (/api/*)" --> Backend
    Backend -- "TLS 1.3 / PKCS12" --> TiDB
    Backend -. "HTTPS si habilitado" .-> DNI
```

---

## 2. Aislamiento respecto a `openlms.tech`

- **Subdominio exclusivo:** `capacitacion.openlms.tech` con su propio virtual host en [`deploy/nginx/capacitacion.openlms.tech.conf`](../deploy/nginx/capacitacion.openlms.tech.conf).
- **Puerto interno exclusivo:** `127.0.0.1:8090` (vinculado únicamente a loopback, no expuesto a Internet).
- **Cookies completamente independientes:**
  - Sesión JWT: `cap_session` (`HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/api`, **sin atributo `Domain`** -> cookie host-only limitada exclusivamente a `capacitacion.openlms.tech`).
  - Protección CSRF: `cap_xsrf` (`HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/api`, host-only).
  - HSTS sin `includeSubDomains` para no imponer directivas a otros subdominios de `openlms.tech`.
- **Frontend sin URLs locales:** `api.ts` usa rutas relativas `/api/...` (cero `localhost:8080` en `frontend/dist/`); Nginx reenvía `/api/` a `http://127.0.0.1:8090` conservando el prefijo.

---

## 3. Artefactos de despliegue preparados (`deploy/`)

- [`deploy/nginx/capacitacion.openlms.tech.conf`](../deploy/nginx/capacitacion.openlms.tech.conf): Configuración Nginx definitiva (HTTP->HTTPS, SSL Let's Encrypt, SPA fallback, caché de `/assets/` y `/covers/`, proxy `/api/` a `127.0.0.1:8090`).
- [`deploy/systemd/capacitacion-backend.service`](../deploy/systemd/capacitacion-backend.service): Servicio systemd endurecido con usuario sin privilegios `capacitacion` y `EnvironmentFile=/etc/capacitacion/backend.env`.
- [`deploy/backend.env.example`](../deploy/backend.env.example): Plantilla completa de variables de entorno sin secretos.
- [`deploy/README-DESPLIEGUE-VPS.md`](../deploy/README-DESPLIEGUE-VPS.md): Guía paso a paso con comandos Ubuntu (Java 17, Maven, Node 24, transferencia segura de `tidb.p12`, compilación, Certbot SSL, actualización y rollback).
- [`backend/src/main/resources/application-prod.properties`](../backend/src/main/resources/application-prod.properties): Perfil Spring Boot `prod` (`127.0.0.1:8090`, `forward-headers-strategy=native` restringido a loopback, `COOKIE_SECURE=true`, `ddl-auto=validate`, `sql.init.mode=never`).

---

## 4. Entorno local preservado

En desarrollo local el frontend continúa en **`http://localhost:4444`** (con proxy Vite `/api -> http://127.0.0.1:8080`) y el backend en **`http://localhost:8080`** (dejando libre el puerto `5173`).
