# Guía de Integración de Consulta de Identidad por DNI (RF02)

> **Estado actual:** **Adaptador completo y probado unitariamente — Pendiente de verificación con proveedor autorizado real.**  
> No se han configurado credenciales de terceros ni se simulan respuestas como si procedieran de RENIEC.

---

## 1. Arquitectura y flujo de consulta

```mermaid
sequenceDiagram
    participant U as Participante (React)
    participant P as Person.jsx
    participant API as InstitutionApi (/api/participant/dni)
    participant ID as IdentityService (RestClient)
    participant EXT as Proveedor Autorizado (HTTPS)

    U->>P: Ingresa 8 dígitos de DNI
    P->>P: Valida /^\d{8}$/ y evita consultas duplicadas
    alt Proveedor deshabilitado (lookup=false)
        P-->>U: Aviso transparente: captura manual habilitada
    else Proveedor habilitado (lookup=true)
        P->>API: POST /api/participant/dni + Cookie JWT + X-XSRF-TOKEN
        API->>ID: lookup(accountId, dni)
        ID->>ID: Valida 8 dígitos + throttling (20s/cuenta, 60 global)
        ID->>EXT: POST HTTPS (Bearer DNI_API_TOKEN, timeout 3s/4s)
        alt 200 OK (DNI coincidente)
            EXT-->>ID: { dni, nombres, apellidos }
            ID-->>API: Result(dni, nombres, apellidos)
            API-->>P: 200 OK
            P-->>U: Autocompleta nombres y apellidos
        else 404 / 429 / 502 / 503
            EXT-->>ID: Error HTTP o timeout
            ID-->>API: ResponseStatusException mapeada sin PII
            API-->>P: Mensaje seguro para el usuario
            P-->>U: Permite continuar con ingreso manual
        end
    end
```

---

## 2. Variables de entorno requeridas

Configurar únicamente en el entorno del backend Spring Boot (nunca con prefijo `VITE_` ni en el repositorio Git):

| Variable | Valor por defecto | Descripción |
| --- | --- | --- |
| `DNI_API_ENABLED` | `false` | Bandera explícita de activación. Debe ser `true` para habilitar consultas salientes. |
| `DNI_API_URL` | *(vacío)* | URL **HTTPS obligatoria** del proveedor autorizado (sin credenciales incrustadas en la URL). |
| `DNI_API_TOKEN` | *(vacío)* | Token Bearer del proveedor autorizado (almacenado en entorno de proceso o `.env.local.secrets` cifrado con DPAPI). |

### Activación cuando se disponga de proveedor autorizado

1. Definir en `.env` local (no versionado):
   ```dotenv
   DNI_API_ENABLED=true
   DNI_API_URL=https://api.proveedor-autorizado.pe/v1/dni
   ```
2. Almacenar `DNI_API_TOKEN` como variable de entorno del proceso o dentro de `.env.local.secrets` cifrado con Windows DPAPI (reconocido automáticamente por `Iniciar.ps1`).
3. Verificar el contrato esperado por `IdentityService.java`:
   - **Solicitud:** `POST` HTTPS con `Authorization: Bearer <DNI_API_TOKEN>` y cuerpo JSON `{"dni": "12345678"}`.
   - **Respuesta esperada:** JSON con `dni` (debe coincidir exactamente con el solicitado), `nombres` (<= 100 caracteres) y `apellidos` (<= 150 caracteres).
   - Si el proveedor contratado utiliza nombres de campo distintos (p. ej. `apellidoPaterno`, `apellidoMaterno`), adaptar únicamente el mapeo en `IdentityService.lookup()` antes de activar `DNI_API_ENABLED=true`.

---

## 3. Controles de seguridad y privacidad implementados

- **HTTPS estricto:** `IdentityService.parseHttpsUri()` rechaza `http://`, URIs malformadas o URLs con `userInfo`.
- **Timeouts:** Conexión `3000 ms`, lectura `4000 ms`.
- **Rate limiting anti-scraping:** Enfriamiento de `20 segundos` por cuenta y máximo `60` ventanas activas simultáneas (`429 TOO_MANY_REQUESTS`), además de prevención de re-consultas repetidas en `Person.jsx`.
- **Manejo de errores:**
  - `400`: DNI distinto de 8 dígitos numéricos.
  - `404`: Documento no encontrado en el proveedor autorizado.
  - `429`: Límite de consultas interno o del proveedor alcanzado.
  - `502`: Error del proveedor, timeout o respuesta incoherente (DNI devuelto distinto al consultado).
  - `503`: Servicio deshabilitado (`DNI_API_ENABLED=false` o sin credenciales válidas).
- **Minimización de datos:** Solo se extraen `dni`, `nombres` y `apellidos`; nunca se imprimen DNI, nombres ni tokens en respuestas de error ni en logs del servidor.

---

## 4. Evidencia actual de pruebas

- `IdentityServiceTest` (3/3 pruebas JUnit pasadas con `MockRestServiceServer`): valida bandera `DNI_API_ENABLED`, rechazo de HTTP/URLs inválidas, `400`, `503`, `404`, `429`, `502`, rechazo de DNI no coincidente y throttling por cuenta.
- `ApiTest`: valida `POST /api/participant/dni` con DNI inválido (`400`) y con proveedor desactivado (`503`).
- **Pendiente:** Prueba real contra un proveedor comercial/institucional autorizado una vez obtenida la suscripción y clave API.
