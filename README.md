# Capacitación

Aplicación React y API Spring Boot 4.2.0. La compilación apunta a Java 17. El backend no crea ni actualiza el esquema. La prueba de integración inicializa únicamente H2 en memoria.

## Proyecto 02 · Semana 17 · Arquitectura de Software

La aplicación en ejecución utiliza exclusivamente capacitacion_db en TiDB Cloud. Las tablas institucionales curso, participante e inscripcion se consultan desde InstitutionRepo mediante Spring JDBC dentro de las transacciones del servicio. Las cuentas, el aula virtual y el progreso mantienen Spring Data JPA e Hibernate. El acceso utiliza cap_account con BCrypt, JWT en cookie HttpOnly y protección CSRF. La tabla usuario preexistente se conserva sin cambios y no otorga permisos.

El 16 de diciembre de 2026 se aplicó V2__institution.sql con autorización. La referencia participante.cuenta_id es opcional y única, y cap_course.capacity comienza en 30. Las capacidades institucionales se leen de curso.capacidad. **No ejecutes nuevamente V1 ni V2 en esta instancia.** La próxima migración será V3 con revisión y autorización previas. La validación de Hibernate cubre las entidades JPA. Verifica también GET /api/offerings para las consultas institucionales.

| Requisito | Recorrido |
| --- | --- |
| RF01 | Crear una cuenta en /registro, iniciar sesión y completar la ficha en /panel. El correo se toma de la cuenta. La ficha exige DNI de ocho dígitos, nombres, apellidos y celular. |
| RF02 | Con proveedor habilitado y consentimiento, la consulta se dispara al ingresar los ocho dígitos. Sin proveedor, el ingreso es manual y no certifica identidad. |
| RF03 y RF06 | Catálogo público con búsqueda, modalidad y vacantes. En /panel/gestion un administrador crea o edita cursos y puede cerrarlos conservando el historial. |
| RF04 | Confirmar en el catálogo y revisar el código en Mis cursos. El curso debe estar disponible y no haber pasado su fecha final en Lima. La reserva y la edición de capacidad bloquean la misma fila del curso. Se rechazan duplicados, sobrecupos y reducciones por debajo de las inscripciones activas. |
| RF05 | Gestión y reportes → Participantes permite buscar, consultar y corregir fichas. El correo de acceso y los roles se gestionan por separado. |
| RF07 | En Gestión y reportes selecciona Cursos, Participantes o Inscripciones, filtra el listado y pulsa Excel o PDF. Solo se exportan las columnas visibles del listado filtrado, sin DNI. Protege los archivos descargados. |
| RF08 | /ingreso autentica ambos roles. STUDENT no puede invocar las rutas /api/admin. ADMIN tiene acceso a Gestión y reportes y a Aula y roles. El registro público siempre crea STUDENT. |

### Activación de la consulta de DNI

El adaptador de IdentityService está desactivado de forma predeterminada. Requiere un proveedor autorizado por la institución. Define DNI_API_URL y DNI_API_TOKEN en el entorno del proceso de Spring antes de iniciar. No introduzcas la clave en Vite, archivos versionados ni parámetros de URL. Iniciar.ps1 conserva las variables del entorno de la terminal.

El contrato previsto es POST HTTPS con Authorization Bearer, cuerpo JSON con el campo dni como texto de ocho dígitos y respuesta JSON con dni, nombres y apellidos. Si el proveedor usa otro contrato, adapta IdentityService antes de activarlo. Comprueba con el proveedor los permisos, la finalidad y el consentimiento. El endpoint interno POST /api/participant/dni requiere sesión y CSRF, limita solicitudes por cuenta y rechaza resultados de otro DNI. No se han enviado DNI a terceros.

## Windows y PowerShell

Instala un JDK 17 desde [Adoptium](https://adoptium.net/temurin/releases/?version=17), [Maven 3.9](https://maven.apache.org/download.cgi) y [Node.js 24 LTS](https://nodejs.org/). Extrae Maven y ajusta las rutas de ejemplo en cada terminal o en las variables del usuario. Ejecuta desde la carpeta capacitacion.

```powershell
$env:JAVA_HOME='C:\Herramientas\jdk-17'
$env:Path="$env:JAVA_HOME\bin;C:\Herramientas\apache-maven-3.9.16\bin;$env:Path"
java -version
mvn -version
node -v
npm.cmd -v
```

## TLS y entorno

En este equipo ya se generaron .env y tidb.p12. No los subas a Git. En otra copia ejecuta una sola vez lo siguiente.

```powershell
.\Preparar.ps1 -CA "$HOME\Downloads\isrgrootx1.pem"
```

El script comprueba la huella SHA-256 de [ISRG Root X1](https://letsencrypt.org/documents/isrg-cp-cps-v6.0/), importa la CA pública y genera claves independientes para JWT y el almacén. Rechaza sobrescribir archivos. Para hacerlo manualmente, omite el script y usa estos comandos.

```powershell
Copy-Item .env.example .env
keytool -printcert -file "$HOME\Downloads\isrgrootx1.pem"
keytool -importcert -alias tidb-ca -file "$HOME\Downloads\isrgrootx1.pem" -storetype PKCS12 -keystore .\tidb.p12
keytool -list -keystore .\tidb.p12 -storetype PKCS12
```

Verifica la huella antes de aceptar. En .env configura TIDB_TRUSTSTORE_URL como URI file:///C:/ruta/tidb.p12. Iniciar.ps1 da prioridad a las variables de entorno TIDB_PASSWORD, TIDB_TRUSTSTORE_PASSWORD y JWT_SECRET. Para las que falten usa el archivo local .env.local.secrets cifrado con DPAPI del usuario de Windows o solicita entrada oculta. Preparar.ps1 genera la clave del almacén y JWT_SECRET (48 bytes aleatorios en Base64). Si preparas todo manualmente, proporciona esos secretos mediante el entorno. Deja vacíos los campos secretos en .env y .env.example. No uses el prefijo VITE_ para secretos. Para cambiar la contraseña de TiDB, define TIDB_PASSWORD en el proceso antes de iniciar. JDBC exige VERIFY_IDENTITY y utiliza el PKCS12 sin recurrir al almacén del sistema.

## Comprobar TiDB y preparar tablas

Con el cliente MySQL instalado, abre una sesión que solicita la contraseña sin escribirla en el comando.

```powershell
mysql --host=gateway01.ap-northeast-1.prod.aws.tidbcloud.com --port=4000 --user=22fFcez4VehBzBF.root --password --ssl-mode=VERIFY_IDENTITY --ssl-ca="$HOME\Downloads\isrgrootx1.pem" capacitacion_db
```

```sql
SELECT DATABASE(), CURRENT_USER(), VERSION();
SHOW STATUS LIKE 'Ssl_cipher';
SHOW TABLES LIKE 'cap_%';
```

Comprueba el esquema y que haya cifrado negociado. Revisa backend/src/main/resources/db/migration/V1__platform.sql con el responsable de la base. Si hay tablas coincidentes, compara definiciones y prepara una migración específica. Si faltan todas y autorizas la creación de las cinco tablas nuevas, desde el cliente iniciado en capacitacion ejecuta una sola vez

```sql
SOURCE backend/src/main/resources/db/migration/V1__platform.sql;
```

Registra versión, fecha y resultado. Si falla parcialmente revisa qué se aplicó antes de continuar. Mantén V1 inmutable tras su aplicación y usa V3 y siguientes para cambios revisados. Hibernate valida el esquema al arrancar. Usa una cuenta limitada a las tablas de la aplicación para operación habitual en vez de root.

## Arranque

En una terminal desde capacitacion ejecuta el script. Lee el entorno y llama a Maven. Espera a que el backend anuncie el arranque en http://localhost:8080.

```powershell
.\Iniciar.ps1
```

En otra terminal ejecuta

```powershell
Set-Location frontend
npm.cmd ci
npm.cmd run dev
```

Abre http://localhost:5173 en ambos modos de color. Usa localhost de forma consistente. COOKIE_SECURE=false es exclusivo del desarrollo HTTP local. En producción usa HTTPS, COOKIE_SECURE=true, FRONTEND_ORIGIN exacto y VITE_API_URL con la ruta completa terminada en /api al compilar. Mantén ambos servicios en el mismo sitio para SameSite Strict. Configura el servidor web para devolver index.html al recargar rutas de React.

## Primer administrador y uso

Registra tu cuenta. Un operador autorizado debe verificar la identidad y el ID antes de promover esa cuenta. Consulta por correo y sustituye los parámetros por valores comprobados en una consulta parametrizada.

```sql
SELECT id, email, role FROM cap_account WHERE email = ?;
UPDATE cap_account SET role='ADMIN', revision=revision+1, version=version+1
WHERE id=? AND email=? AND role='STUDENT';
```

Vuelve a iniciar sesión. En Aula y roles crea un borrador, añade lecciones y marca Publicado al guardar. En otra sesión de estudiante prueba la inscripción y el avance. Eliminar archiva el curso. Cambiar el rol invalida las sesiones de esa persona. Salir revoca todas las sesiones propias. El JWT expira en una hora.

## Probar la API

```powershell
$api='http://localhost:8080/api'
Invoke-RestMethod "$api/courses"
$csrf=Invoke-RestMethod "$api/csrf" -SessionVariable web
$cred=Get-Credential -Message 'Correo y clave de la plataforma'
$body=@{email=$cred.UserName;password=$cred.GetNetworkCredential().Password} | ConvertTo-Json
Invoke-RestMethod "$api/login" -Method Post -WebSession $web -Headers @{'X-XSRF-TOKEN'=$csrf.token} -ContentType 'application/json' -Body $body
Remove-Variable body,cred
Invoke-RestMethod "$api/me" -WebSession $web
```

Solicita GET /api/csrf con la misma sesión antes de cada escritura y envía token en X-XSRF-TOKEN. POST /api/register añade name a los campos del login. POST /api/logout cierra la sesión. PUT /api/enroll/{curso} inscribe y PUT /api/enroll/{curso}/{leccion} marca avance. GET /api/admin/users requiere ADMIN. Las operaciones de cursos y lecciones están en Api.java bajo /api/admin/courses.

## Pruebas y compilación

```powershell
Set-Location backend
mvn test
mvn package
Set-Location ..\frontend
npm.cmd ci
npm.cmd test
npm.cmd run build
```

ApiTest ejecuta solicitudes HTTP reales contra un puerto aleatorio y H2 con V1, las tablas de prueba institucionales y V2. El flujo verifica permisos, edición, dos solicitudes concurrentes por una vacante, inscripciones y progreso. Vitest comprueba progreso, lectura de Excel y estructura de PDF. Para verificar la base real, confirma que Hibernate valide el esquema al arrancar y que GET /api/courses devuelva HTTP 200. No vuelvas a aplicar V1 si ya están las cinco tablas. Antes de producción añade límites de intentos de acceso en el proxy, revisa las políticas de imágenes externas y mide el catálogo con el volumen previsto. Actualmente se carga completo.

