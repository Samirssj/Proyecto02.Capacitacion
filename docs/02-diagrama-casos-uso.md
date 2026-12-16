# Diagrama de Casos de Uso UML

El diagrama refleja exclusivamente los actores y casos de uso implementados en el sistema **Capacitación**.

## 1. Actores del sistema

- **Visitante:** Usuario no autenticado que explora el catálogo público de cursos disponibles y crea su cuenta.
- **Participante (`STUDENT`):** Usuario autenticado que registra/actualiza su ficha personal, consulta su DNI (cuando el proveedor está habilitado), se inscribe en cursos y revisa sus constancias.
- **Administrador (`ADMIN`):** Personal institucional autorizado para gestionar cursos, administrar participantes, anular inscripciones, emitir los cinco reportes en Excel/PDF y gestionar cuentas/aula virtual.
- **Proveedor Autorizado de Identidad (Sistema Externo):** Servicio HTTPS externo invocado por `IdentityService` únicamente cuando `DNI_API_ENABLED=true` y con credenciales válidas.

---

## 2. Diagrama de Casos de Uso (Mermaid)

```mermaid
flowchart LR
    Visitante(["Visitante"])
    Participante(["Participante (STUDENT)"])
    Admin(["Administrador (ADMIN)"])
    Proveedor(["Proveedor DNI Autorizado"])

    subgraph Sistema["Sistema Web Capacitación Institucional"]
        UC1["CU-01: Consultar catálogo público de cursos (RF03)"]
        UC2["CU-02: Registrarse e iniciar/cerrar sesión (RF08)"]
        UC3["CU-03: Registrar y editar ficha de participante (RF01)"]
        UC4["CU-04: Consultar datos por DNI (RF02)"]
        UC5["CU-05: Inscribirse a curso con control de vacantes (RF04)"]
        UC6["CU-06: Consultar constancias y aula virtual"]
        UC7["CU-07: Administrar cursos y eliminación lógica (RF06)"]
        UC8["CU-08: Administrar participantes y filtrar por curso (RF05)"]
        UC9["CU-09: Anular inscripción y liberar vacante (RF04/RF05)"]
        UC10["CU-10: Generar y exportar 5 reportes Excel/PDF (RF07)"]
        UC11["CU-11: Gestionar roles de cuentas (RF08)"]
    end

    Visitante --> UC1
    Visitante --> UC2

    Participante --> UC1
    Participante --> UC2
    Participante --> UC3
    Participante --> UC5
    Participante --> UC6
    UC3 -. "«extend» si DNI_API_ENABLED=true" .-> UC4
    UC4 --> Proveedor

    Admin --> UC2
    Admin --> UC7
    Admin --> UC8
    Admin --> UC9
    Admin --> UC10
    Admin --> UC11
```

---

## 3. Resumen de precondiciones y reglas clave

| Caso de Uso | Rol requerido | Reglas principales |
| --- | --- | --- |
| **CU-01** | Público / Autenticado | Muestra únicamente cursos `DISPONIBLE` para visitantes/estudiantes (excluye `INACTIVO`). |
| **CU-02** | Público / Autenticado | El registro público crea siempre `STUDENT`. Login y registro protegidos por CSRF y rate limiter (`429`). |
| **CU-03** | `STUDENT` / `ADMIN` | Exige DNI de 8 dígitos único, nombres, apellidos y celular; impide fechas de nacimiento futuras; cada cuenta solo edita su propia ficha (`PUT /api/participant`). |
| **CU-04** | `STUDENT` / `ADMIN` | Si `DNI_API_ENABLED=false` devuelve `503` y permite captura manual. Controla límite de consultas (`429`) y errores del proveedor (`404`/`502`). |
| **CU-05** | `STUDENT` / `ADMIN` | Requiere ficha completa, curso `DISPONIBLE`, fecha vigente en `America/Lima` y vacantes > 0; adquiere bloqueo `FOR UPDATE`; reactiva inscripciones previamente anuladas respetando `UNIQUE(participante_id, curso_id)`. |
| **CU-07** | `ADMIN` | Impide `fecha_fin < fecha_inicio`, impide reducir capacidad por debajo de inscritos activos y realiza eliminación lógica (`estado = 'INACTIVO'`) preservando el historial. |
| **CU-08 / CU-09** | `ADMIN` | Permite buscar, filtrar por curso (`?cursoId=`), editar ficha y anular inscripción (`ANULADA`) liberando automáticamente la vacante. |
| **CU-10** | `ADMIN` | Cubre los 5 reportes oficiales de RF07 con filtros, totales, fechas `es-PE`, protección contra fórmulas en `.xlsx` y exclusión del DNI. |
| **CU-11** | `ADMIN` | Impide que un administrador se quite su propio rol y revoca inmediatamente los JWT previos del usuario modificado (`revision + 1`). |
