# Manual Técnico, Primer Administrador y Guía de Despliegue

## 1. Requisitos de entorno

- **Java:** JDK 17+ (el proyecto compila con `--release 17`; verificado localmente en JDK 26.0.1).
- **Maven:** Apache Maven 3.9.x (`mvn`).
- **Node.js:** Node 24 LTS + `npm`.
- **Base de datos:** TiDB Cloud (`capacitacion_db`) con certificado raíz público `ISRG Root X1` importado en almacén PKCS12 (`tidb.p12`).

---

## 2. Configuración inicial y TLS (entorno nuevo)

1. Desde la carpeta `capacitacion/`, ejecutar una única vez `Preparar.ps1` apuntando al certificado raíz oficial `isrgrootx1.pem`:
   ```powershell
   .\Preparar.ps1 -CA "$HOME\Downloads\isrgrootx1.pem"
   ```
   El script verifica la huella SHA-256 oficial de ISRG Root X1, genera `tidb.p12`, crea `.env` a partir de `.env.example` y guarda `TIDB_TRUSTSTORE_PASSWORD` y `JWT_SECRET` cifrados con Windows DPAPI en `.env.local.secrets`.
2. Nunca subir `.env`, `.env.local.secrets` ni `tidb.p12` al repositorio Git (ya excluidos en `.gitignore`).

---

## 3. Ejecución local

### Backend (puerto 8080)
```powershell
$env:FRONTEND_ORIGIN = "http://localhost:4444"
.\Iniciar.ps1
```
`Iniciar.ps1` carga las variables no secretas de `.env`, descifra los secretos en memoria del proceso sin imprimirlos y ejecuta `mvn spring-boot:run`. Al finalizar, limpia las variables del proceso.

### Frontend (puerto 4444 — dejando libre 5173)
```powershell
Set-Location .\frontend
npm.cmd ci
.\node_modules\.bin\vite.cmd --port 4444 --strictPort
```
Abrir `http://localhost:4444` en navegador moderno.

---

## 4. Procedimiento seguro para crear el primer administrador (RF08)

El sistema **no incluye contraseñas predeterminadas** ni permite elegir rol `ADMIN` en `/registro`. Para habilitar el primer administrador cuando el responsable lo autorice:

1. La persona designada crea su cuenta normalmente en `/registro` (obtendrá rol `STUDENT` con contraseña hasheada con `BCrypt`).
2. Un operador autorizado verifica primero en modo solo lectura:
   ```powershell
   .\PromoverAdmin.ps1 -Email "correo.autorizado@institucion.edu.pe" -DryRun
   ```
3. Con autorización confirmada, ejecuta el procedimiento interactivo:
   ```powershell
   .\PromoverAdmin.ps1 -Email "correo.autorizado@institucion.edu.pe"
   ```
4. El script (`PromoverAdmin.ps1` + `backend/scripts/PromoteAdminTool.java`):
   - Se conecta a TiDB Cloud mediante TLS `VERIFY_IDENTITY` y `tidb.p12`.
   - Muestra únicamente metadatos no sensibles (`id`, `email`, `role`, `revision`, `version`).
   - Exige confirmación explícita escribiendo `PROMOVER`.
   - Ejecuta `UPDATE cap_account SET role='ADMIN', revision=revision+1, version=version+1 WHERE id=? AND LOWER(email)=? AND role='STUDENT'` en transacción atómica, revocando inmediatamente cualquier JWT previo.
5. El administrador vuelve a iniciar sesión en `/ingreso` para recibir un JWT con rol `ADMIN`.

> **Estado actual:** La primera cuenta administrativa (`ID = 1`, correo oculto `s***@gmail.com`) fue promovida de forma autorizada mediante `PromoverAdmin.ps1`, conservando intacto su hash `BCrypt` e incrementando `revision` y `version` (`1 -> 2`).

---

## 5. Compilación y empaquetado para despliegue

### Backend (JAR ejecutable)
```powershell
Set-Location .\backend
mvn test
mvn package -DskipTests
# Artefacto generado: backend/target/backend-1.0.0.jar
```

### Frontend (estático)
```powershell
Set-Location .\frontend
$env:VITE_API_URL = "https://api.tu-dominio.edu.pe/api"
npm.cmd test
npm.cmd run build
# Artefacto generado: frontend/dist/
```

### Variables obligatorias en producción
- `DB_HOST`, `DB_PORT`, `DB_NAME=capacitacion_db`, `DB_USER`, `TIDB_PASSWORD`
- `TIDB_TRUSTSTORE_URL`, `TIDB_TRUSTSTORE_PASSWORD`
- `JWT_SECRET` (mínimo 32 bytes aleatorios en Base64)
- `FRONTEND_ORIGIN` (origen HTTPS exacto del frontend, sin barra final)
- `COOKIE_SECURE=true` (obligatorio sobre HTTPS)
- `DNI_API_ENABLED`, `DNI_API_URL`, `DNI_API_TOKEN` (opcionales hasta contar con proveedor autorizado)
- Configurar el servidor web estático (Nginx/Caddy/Cloudflare) con fallback SPA hacia `index.html` y límite de tasa perimetral adicional.

---

## 6. Preparación del repositorio para GitHub

El repositorio Git local está inicializado en `capacitacion/` (rama `main`) con historial limpio por fases y `.gitignore` verificado:
- Excluidos: `.env`, `.env.local.secrets`, `*.p12`, `*.pem`, `target/`, `node_modules/`, `dist/`, `.agent/`, `.agents/`, `.impeccable/`, `skills-lock.json`.
- Cuando el propietario autorice publicarlo en GitHub:
  ```powershell
  git status
  git remote add origin https://github.com/<usuario>/<repositorio>.git
  git push -u origin main
  ```
