# Manual de Usuario — Plataforma Capacitación

## 1. Navegación general

- **Header flotante superior:** Permite navegar entre **Inicio**, **Catálogo**, **Mi panel** (usuarios autenticados), **Gestión institucional** (solo `ADMIN`) y alternar entre **modo claro** y **modo oscuro** con el botón de tema.
- La interfaz se adapta automáticamente a pantallas de escritorio, tablet y móvil (`375px` a `1920px`).

---

## 2. Guía para el Participante (`STUDENT`)

### 2.1 Explorar el catálogo (RF03)
1. Accede a `/` (Inicio) o al bloque **Catálogo de cursos**.
2. Utiliza el buscador por código o nombre y el filtro por modalidad (`VIRTUAL`, `PRESENCIAL`, `HIBRIDA`).
3. Cada tarjeta muestra código, descripción, fechas de inicio y fin, horario, modalidad, vacantes disponibles y estado del curso.

### 2.2 Crear cuenta e iniciar sesión (RF08)
1. Haz clic en **Registrarse** (`/registro`), ingresa tu nombre, correo electrónico y una contraseña segura (mínimo 8 caracteres).
2. Para reingresar posteriormente, utiliza **Ingresar** (`/ingreso`).
3. Para salir de forma segura (revocando tu sesión), pulsa **Salir** en la barra superior.

### 2.3 Completar y actualizar tu ficha de participante (RF01 y RF02)
1. Ingresa a **Mi panel** (`/panel`).
2. Completa los campos obligatorios marcados con `*`:
   - **DNI** (8 dígitos numéricos).
   - **Nombres** y **Apellidos**.
   - **Celular** (formato peruano `9XXXXXXXX`: debe comenzar por `9` y tener exactamente 9 dígitos numéricos).
   - Campos complementarios: **Fecha de nacimiento** (anterior a la fecha actual), **Institución de procedencia** y **Profesión**.
3. *Consulta asistida de DNI (RF02):* Si el proveedor autorizado (ApiPeruDev) está habilitado, marca la autorización del titular y pulsa el botón **Consultar** junto al campo DNI (8 dígitos) para prellenar tus nombres y apellidos. Si ya habías escrito texto, el sistema solicitará confirmación antes de reemplazarlo y pedirá confirmar los datos antes de guardar. No existe integración directa con RENIEC; cuando el proveedor no esté habilitado o no responda, el registro manual permanece siempre disponible.
4. Una vez registrada tu ficha, puedes consultar tus datos en cualquier momento y actualizarlos con el botón **Editar mi ficha**.

### 2.4 Inscribirse a un curso (RF04)
1. Con tu ficha registrada, selecciona un curso con estado **DISPONIBLE** y vacantes mayores a cero.
2. Pulsa **Inscribirme** y confirma la operación.
3. El sistema verifica disponibilidad y unicidad en tiempo real, descuenta una vacante y muestra tu **código único de constancia**.

---

## 3. Guía para el Administrador (`ADMIN`)

Al iniciar sesión con una cuenta `ADMIN`, aparecen las opciones administrativas en el panel:

### 3.1 Gestión de cursos (RF06)
- En **Gestión institucional → Cursos**:
  - Pulsa **Nuevo curso** para registrar código, nombre, fechas, horario, modalidad, capacidad y estado.
  - Pulsa **Editar** en cualquier curso para actualizar datos, cambiar estado (`DISPONIBLE`, `CERRADO`, `FINALIZADO`) o ajustar capacidad (nunca menor al número de inscritos activos).
  - Pulsa **Eliminar lógicamente** para pasar el curso a estado `INACTIVO`: deja de mostrarse en el catálogo público pero conserva intacto el historial de inscripciones.

### 3.2 Gestión de participantes e inscripciones (RF05 y RF04)
- En **Participantes**:
  - Busca por DNI, nombres, apellidos o correo.
  - Filtra participantes por curso usando el selector **Todos los cursos**.
  - Pulsa **Editar** para corregir datos de la ficha de un participante.
- En **Inscripciones**:
  - Revisa constancias, estados (`ACTIVA` / `ANULADA`) y fechas en formato peruano (`dd/mm/aaaa`).
  - Pulsa **Anular** en una inscripción `ACTIVA` para anularla y liberar automáticamente la vacante del curso.

### 3.3 Emisión de los 5 reportes oficiales (RF07)
- En **Gestión institucional → Reportes**, selecciona cualquiera de los cinco reportes obligatorios:
  1. **General de participantes inscritos**
  2. **Participantes por curso** (con filtro de curso)
  3. **Inscripciones por rango de fechas** (con filtros **Desde** y **Hasta**)
  4. **Cursos con mayor número de participantes**
  5. **Vacantes disponibles**
- Revisa los totales al pie de la tabla y pulsa **Exportar Excel (.xlsx)** o **Exportar PDF (.pdf)** para descargar el archivo institucional listo para impresión o archivo (sin exponer DNI).
