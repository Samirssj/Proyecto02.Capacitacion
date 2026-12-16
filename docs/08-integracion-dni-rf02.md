# Guía de Integración de Consulta de Identidad por DNI — ApiPeruDev (RF02)

> **Estado actual:** **Adaptador completo conforme al contrato oficial de ApiPeruDev y probado con proveedor simulado (`MockRestServiceServer`) — Pendiente de consulta real autorizada.**  
> **Aviso institucional:** No existe integración directa con RENIEC; el servicio asiste el llenado de nombres y apellidos mediante un proveedor externo autorizado y **la coincidencia de nombres no constituye prueba oficial de identidad**.

---

## 1. Contrato oficial del proveedor evaluado (ApiPeruDev)

Referencia oficial: `https://docs.apiperu.dev/referencia/consultar-dni/`

- **Método y URL:** `POST https://api.apiperu.dev/dni` *(configurable vía `DNI_API_URL`, HTTPS obligatorio)*.
- **Cabeceras:**
  - `Accept: application/json`
  - `Content-Type: application/json`
  - `Authorization: Bearer <DNI_API_TOKEN>` *(exclusivamente desde el backend; nunca en React ni en Git)*.
- **Cuerpo de solicitud:**
  ```json
  { "dni": "44556677" }
  ```
- **Respuesta exitosa esperada (`200 OK`):**
  ```json
  {
    "success": true,
    "data": {
      "numero": "44556677",
      "nombres": "JUAN CARLOS",
      "apellido_paterno": "PEREZ",
      "apellido_materno": "GARCIA"
    }
  }
  ```
  `IdentityService` extrae **exclusivamente** `dni` (`numero`), `nombres` y `apellidos` (`apellido_paterno + " " + apellido_materno`), descartando cualquier otro campo (minimización de datos).

---

## 2. Flujo de consulta y controles de seguridad

```mermaid
sequenceDiagram
    participant U as Participante (React)
    participant P as Person.jsx (Botón Consultar)
    participant API as InstitutionApi (/api/participant/dni)
    participant ID as IdentityService (RestClient)
    participant EXT as ApiPeruDev (POST HTTPS)

    U->>P: Ingresa 8 dígitos, autoriza consulta y pulsa Consultar
    P->>P: Valida /^\d{8}$/, autorización y evita consultas repetidas
    alt Proveedor deshabilitado (lookup=false)
        P-->>U: Estado "Servicio no disponible" · Registro manual activo
    else Proveedor habilitado (lookup=true)
        P->>API: POST /api/participant/dni { dni, consent: true } + cap_session + X-XSRF-TOKEN
        API->>API: Verifica sesión, consent=true y ficha propia aún no registrada
        API->>ID: lookup(accountId, dni, clientIp)
        ID->>ID: Rate limit por IP (15/min) + cuenta (20s cooldown, 10/h) + global (60)
        ID->>EXT: POST HTTPS Bearer (timeout 3s/5s)
        alt 200 OK y success=true (DNI coincidente)
            EXT-->>ID: { success: true, data: { numero, nombres, apellido_paterno, apellido_materno } }
            ID-->>API: Result(dni, nombres, apellidos)
            API-->>P: 200 OK
            P-->>U: Pide confirmación si había texto escrito y exige confirmar antes de guardar
        else 400 / 401 / 404 / 422 / 429 / 5xx / timeout / JSON inválido
            EXT-->>ID: Error o timeout
            ID-->>API: Error mapeado sin token ni PII
            API-->>P: Mensaje seguro al usuario
            P-->>U: Permite continuar con registro manual
        end
    end
```

---

## 3. Variables de entorno requeridas (solo backend)

```env
DNI_API_ENABLED=false
DNI_API_URL=https://api.apiperu.dev/dni
DNI_API_TOKEN=
```

- **Local (`Iniciar.ps1`):** definir `DNI_API_ENABLED=true` y `DNI_API_URL` en `.env` local (excluido de Git) y cargar `DNI_API_TOKEN` en variable de entorno del proceso o cifrado con DPAPI en `.env.local.secrets`.
- **Producción (`/etc/capacitacion/backend.env`, `chmod 600`):** actualizar `DNI_API_ENABLED=true` y `DNI_API_TOKEN` solo tras autorizar el uso del proveedor, luego reiniciar `capacitacion-backend.service`.

---

## 4. Manejo de errores y protección contra abuso

| Condición | Respuesta HTTP interna | Comportamiento en interfaz (`Person.jsx`) |
| --- | --- | --- |
| DNI distinto de 8 dígitos o sin `consent: true` | `400 Bad Request` | Alerta de validación sin invocar proveedor. |
| Usuario no autenticado | `401 Unauthorized` | Acceso denegado por Spring Security. |
| Ficha propia ya registrada | `409 Conflict` | Bloquea el uso del endpoint como buscador abierto. |
| Proveedor deshabilitado (`DNI_API_ENABLED=false`) o credenciales `401`/`403` | `503 Service Unavailable` | Estado "Servicio no disponible" (sin exponer token) y captura manual habilitada. |
| Documento no encontrado (`404` o `success: false`) | `404 Not Found` | Mensaje claro y registro manual habilitado. |
| Límite de IP (`15/min`), cuenta (`20s`, `10/h`) o cuota del proveedor (`429`) | `429 Too Many Requests` | Aviso de espera y opción de llenado manual. |
| Timeout (`3s`/`5s`), fallo de conexión, JSON inválido o DNI no coincidente | `502 Bad Gateway` | Aviso seguro y continuidad con registro manual. |

---

## 5. Estado de pruebas

- `IdentityServiceTest` (4 pruebas unitarias con `MockRestServiceServer`): valida configuración HTTPS, contrato oficial ApiPeruDev (`apellido_paterno` + `apellido_materno`), minimización de datos, `400`/`404`/`422`/`429`/`401->503`/`500->502`, JSON malformado, DNI no coincidente y límites por cuenta e IP sin filtrar tokens.
- `ApiTest`: valida `401` sin sesión, `400` sin `consent`, `400` DNI inválido, `503` deshabilitado, registro manual alternativo `200` y `409` una vez registrada la ficha propia.
- **Pendiente para cerrar RF02 al 100%:** cargar un `DNI_API_TOKEN` válido en entorno autorizado y ejecutar una verificación real.
