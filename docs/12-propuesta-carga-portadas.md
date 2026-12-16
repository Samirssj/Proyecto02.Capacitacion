# Propuesta Técnica — Carga y Gestión Administrativa de Portadas de Cursos

> **Estado:** Propuesta arquitectónica pendiente de autorización.  
> **Nota:** Actualmente la tabla `curso` en `capacitacion_db` no posee columna de imagen; mientras no se autorice la migración `V3`, el frontend resuelve portadas locales optimizadas mediante [`CourseCover.tsx`](../frontend/src/components/CourseCover.tsx) sin alterar el esquema real de TiDB Cloud.

---

## 1. Cambios requeridos en la base de datos (`V3__course_covers.sql`)

```sql
-- Migración propuesta V3 (NO ejecutada; requiere revisión y autorización previa)
ALTER TABLE curso
  ADD COLUMN portada_url VARCHAR(512) NULL,
  ADD COLUMN portada_alt VARCHAR(200) NULL;
```

- Mantiene compatibilidad hacia atrás (`NULL` usa la portada predeterminada por código/temática en `CourseCover`).
- No almacena binarios `BLOB` en TiDB Cloud para evitar inflar el tamaño de páginas y respaldos.

---

## 2. Cambios en DTO, Repositorio y Controladores (Backend Spring Boot)

- **DTO (`Institution.Offering`):** agregar campos opcionales `@Size(max = 512) String portadaUrl` y `@Size(max = 200) String portadaAlt`.
- **Repositorio (`InstitutionRepo`):** incluir `c.portada_url` y `c.portada_alt` en `listings()`, `save()` y crear `updateCover(long id, String url, String alt)`.
- **Endpoints administrativos (`ADMIN` + CSRF obligatorio):**
  - `POST /api/admin/offerings/{id}/cover` (`multipart/form-data`, campo `file`): valida, re-codifica a WebP, almacena en almacenamiento de objetos y actualiza `portada_url`.
  - `DELETE /api/admin/offerings/{id}/cover`: limpia `portada_url` y elimina el objeto en almacenamiento (volviendo a la portada por defecto).

---

## 3. Almacenamiento recomendado y compatibilidad de despliegue

| Alternativa | Ventajas | Compatibilidad con despliegue moderno |
| --- | --- | --- |
| **Cloudflare R2 / Amazon S3 (Recomendada)** | Almacenamiento de objetos persistente, sin costo de egress (R2), entrega vía CDN con cabeceras `Cache-Control: public, max-age=31536000, immutable`. | 100% compatible con contenedores efímeros (Render, Railway, Fly.io, Cloud Run) y Vercel. |
| Disco local del servidor | Simple en desarrollo local. | **No recomendada** en producción cloud (los contenedores efímeros pierden archivos al redesplegar). |

---

## 4. Validación de formatos, límites y seguridad

1. **Límite de tamaño:** Máximo **2 MB** por archivo (`spring.servlet.multipart.max-file-size=2MB`), relación recomendada `16:10` o `16:9` (mínimo `640×400`, máximo `2560×1600`).
2. **Formatos permitidos:** Exclusivamente **WebP, PNG y JPEG**.
3. **Bloqueo estricto de contenido activo:** Prohibir `.svg`, `.html`, `.js`, `.exe`, `.sh`, `.jsp`, `.php` y cualquier formato capaz de ejecutar scripts o XSS almacenado.
4. **Verificación por firma binaria (magic bytes):** Nunca confiar solo en `Content-Type` ni en la extensión; decodificar la imagen con `ImageIO` / librería de imágenes y **re-codificar a WebP** eliminando metadatos EXIF/GPS.
5. **Nombres seguros:** Generar clave aleatoria `covers/course-{id}-{uuid}.webp` (sin usar el nombre original del archivo del cliente para impedir path traversal).
6. **Entrega segura:** Servir desde dominio estático separado con `X-Content-Type-Options: nosniff` y `Content-Security-Policy` restrictiva.
