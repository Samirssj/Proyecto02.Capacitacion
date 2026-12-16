# Sistema de Diseño — Capacitación

Documentación oficial de tokens cromáticos, materiales visuales, jerarquía tipográfica y criterios de accesibilidad de la plataforma web **Capacitación** (*Sistema Web de Registro e Inscripción de Participantes a Cursos de Capacitación Institucional*).

- **Fuente única de verdad (CSS Custom Properties):** `frontend/src/styles/base.css` y `frontend/src/styles/institution.css`.
- **Dirección aprobada:** **Obsidian Glass (Modo Oscuro)** + **Crystal Glass (Modo Claro)**, definida con **UI UX Pro Max** y auditada con **Impeccable** (0 hallazgos en `impeccable detect`).
- **Principio rector:** Negros neutros en oscuro y blancos perla luminosos en claro; sin lavados azules o morados sobre el lienzo completo; uso selectivo del cristal en tres niveles de material.

---

## 1. Paleta Cromática Centralizada

### 1.1 Modo Claro — Crystal Glass (`:root`)

| Rol | Token CSS | Código HEX / Valor | Contraste verificado (WCAG 2.2 AA) |
| --- | --- | --- | --- |
| Fondo principal | `--bg` | `#F5F5F7` | Base del lienzo |
| Superficie principal | `--surface` | `#FFFFFF` | Base de tarjetas y formularios |
| Superficie elevada | `--surface-elevated` | `#FFFFFF` | Separada por borde `#DDE0E6` y sombra suave |
| Superficie secundaria | `--surface-secondary` | `#EBEDF1` | Cabeceras de tabla y bloques secundarios |
| Superficie hover | `--surface-hover` | `#E5E8EE` | Estado interactivo en filas/botones |
| Borde estándar / fuerte | `--border` / `--border-strong` | `#DDE0E6` / `#C5CAD3` | Definición nítida sin saturación |
| Texto principal | `--ink` | `#1D1D1F` | **15.46:1** sobre `--bg` · **16.83:1** sobre `--surface` (AAA) |
| Texto secundario | `--muted` | `#6E6E73` | **4.66:1** sobre `--bg` · **5.07:1** sobre `--surface` (AA) |
| Placeholder | `--placeholder` | `#6E6E73` | **5.07:1** sobre `--input-bg` (AA) |
| Acento de texto / enlaces | `--blue` / `--blue-hover` | `#0066CC` / `#005BB5` | **5.11:1** sobre `--bg` · **5.57:1** sobre `--surface` (AA) |
| Botón primario / hover | `--primary-bg` / `--primary-bg-hover` | `#0071E3` / `#005BB5` | **4.70:1** / **6.64:1** con `#FFFFFF` (AA) |
| Tinte de acento | `--tint` / `--tint-hover` | `#EAF3FF` / `#DCEBFF` | **4.98:1** con `--blue` (AA) |

> **Justificación WCAG:** En modo claro, `#0071E3` cumple AA con texto blanco en botones (`4.70:1`) y sobre `#FFFFFF` (`4.70:1`), pero como texto sobre `#F5F5F7` desciende a `4.31:1`. Por ello se asigna `#0071E3` a botones primarios y foco, y `#0066CC` (`5.11:1`) a enlaces de texto para alcanzar **100 % de cumplimiento WCAG 2.2 AA**.

### 1.2 Modo Oscuro — Obsidian Glass (`[data-theme="dark"]`)

| Rol | Token CSS | Código HEX / Valor | Contraste verificado (WCAG 2.2 AA) |
| --- | --- | --- | --- |
| Fondo principal | `--bg` | `#08090B` | Negro neutro puro (sin tinte morado/azul) |
| Superficie principal | `--surface` | `#111318` | Base de formularios, tablas y paneles |
| Superficie elevada | `--surface-elevated` | `#17191F` | Tarjetas y controles elevados |
| Superficie hover | `--surface-hover` | `#20232B` | Estado interactivo en filas/botones |
| Borde estándar / fuerte | `--border` / `--border-strong` | `#30333B` / `#414550` | Separación clara entre superficies oscuras |
| Texto principal | `--ink` | `#F5F5F7` | **18.29:1** sobre `--bg` · **17.07:1** sobre `--surface` (AAA) |
| Texto secundario | `--muted` | `#A1A1AA` | **7.77:1** sobre `--bg` · **7.25:1** sobre `--surface` (AAA) |
| Placeholder | `--placeholder` | `#8E8E98` | **5.73:1** sobre `--input-bg` (AA) |
| Acento / enlaces / foco | `--blue` / `--blue-hover` | `#2997FF` / `#52ACFF` | **6.61:1** sobre `--bg` · **6.16:1** sobre `--surface` (AA+) |
| Botón primario / hover | `--primary-bg` / `--primary-bg-hover` | `#006EDB` / `#005FC2` | **4.94:1** / **6.15:1** con `#FFFFFF` (AA) |
| Tinte de acento | `--tint` / `--tint-hover` | `#13243B` / `#1A3150` | **5.19:1** con `--blue` (AA) |

---

## 2. Colores Semánticos y Estados Institucionales

Ningún estado debe depender únicamente del color: se acompañan siempre de etiqueta textual o icono.

| Estado | Token | Modo Claro (HEX / Fondo) | Modo Oscuro (HEX / Fondo) | Contraste mínimo |
| --- | --- | --- | --- | --- |
| Éxito | `--sem-success` | `#1B7A3D` / `#EAF6EE` | `#30D158` / `rgba(48, 209, 88, 0.14)` | `5.39:1` / `9.19:1` |
| Error | `--sem-error` | `#C42B1C` / `#FDECEA` | `#FF6961` / `rgba(255, 105, 97, 0.14)` | `5.66:1` / `6.59:1` |
| Advertencia | `--sem-warning` | `#9A5B00` / `#FEF5E6` | `#FFD60A` / `rgba(255, 214, 10, 0.14)` | `5.43:1` / `13.16:1` |
| Información | `--sem-info` | `#0066CC` / `#EAF3FF` | `#64D2FF` / `rgba(100, 210, 255, 0.14)` | `5.57:1` / `10.80:1` |
| Curso disponible | `--state-disponible` | `#1B7A3D` | `#30D158` | `≥ 5.39:1` |
| Curso cerrado | `--state-cerrado` | `#6E6E73` | `#A1A1AA` | `≥ 5.07:1` |
| Curso finalizado | `--state-finalizado` | `#515154` | `#9898A6` | `≥ 6.50:1` |
| Inscripción activa | `--state-activa` | `#0066CC` | `#2997FF` | `≥ 5.57:1` |
| Inscripción anulada | `--state-anulada` | `#C42B1C` | `#FF6961` | `≥ 5.66:1` |

---

## 3. Arquitectura de Materiales (3 Niveles)

| Nivel | Material | Componentes asignados | Tokens clave | Objetivo |
| --- | --- | --- | --- | --- |
| **Nivel 1** | **Liquid Glass** | Header flotante centrado (`header`), notificaciones (`.toast`), controles flotantes | `--liquid-bg`, `--liquid-blur`, `--liquid-border`, `--liquid-rim`, `--shadow-liquid` | Piezas independientes sobre el contenido desplazable con transparencia y reflejo superior sutil. |
| **Nivel 2** | **Light Glass** | Tarjetas de cursos (`.offering`, `.card`), modales, paneles destacados | `--light-glass-bg`, `--light-glass-blur`, `--light-glass-border`, `--shadow-light-glass` | Profundidad moderada y separación limpia respecto al fondo sin comprometer lectura. |
| **Nivel 3** | **Solid Surface** | Formularios (`article:has(form)`), tablas y reportes (`article:has(table)`, `.scroll`), navegación lateral (`aside`), campos de entrada (`input`, `select`, `textarea`) | `--solid-bg`, `--solid-border`, `--shadow-solid` | Máxima legibilidad, contraste y productividad en tareas de gestión de datos. |

---

## 4. Tipografía, Radios, Espaciados y Transiciones

- **Familia tipográfica:** `-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif` (nativa del sistema, cero reflow por fuentes externas).
- **Escala tipográfica:** `h1: clamp(38px, 5.5vw, 68px)` (`letter-spacing: -0.038em`), `h2: clamp(26px, 3.6vw, 36px)`, `h3: 21px`, cuerpo `16px/1.6`, metadatos/tablas `14px` con `font-variant-numeric: tabular-nums`.
- **Radios de borde:** `--radius-sm: 10px`, `--radius-md: 12px`, `--radius-lg: 16px`, `--radius-xl: 20px`, `--radius-pill: 999px` (header flotante y botones primarios).
- **Escala de espaciado:** múltiplos de `4px` (`--space-1: 4px` hasta `--space-6: 24px`).
- **Transiciones:** `--transition-fast: 160ms ease` (color/borde/fondo), `--transition-base: 220ms ease` (elevación y sombra). Se respeta `@media (prefers-reduced-motion: reduce)` y `@media (forced-colors: active)`.

---

## 5. Reglas de Gobernanza del Sistema

1. **Prohibido hardcodear colores** dentro de componentes JSX/TSX o selectores individuales; todo valor visual debe referenciar un token de `:root` / `[data-theme="dark"]`.
2. **Inicialización sin FOUC:** `frontend/index.html` declara `<meta name="color-scheme" content="light dark">` e inicializa `data-theme` antes del primer pintado.
3. **Header flotante invariante:** mantener posición centrada (`width: min(980px, 94%)`), forma `999px`, comportamiento `sticky` y material Nivel 1 Liquid Glass.
