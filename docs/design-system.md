# Sistema de Diseño — Capacitación (Identidad Monocromática OpenLMS)

Documentación oficial de tokens cromáticos, materiales visuales, tipografía y accesibilidad de la plataforma web **Capacitación** (*Sistema Web de Registro e Inscripción de Participantes a Cursos de Capacitación Institucional*), alineada con la identidad visual monocromática de **OpenLMS** (`https://openlms.tech/`).

- **Fuente única de verdad (CSS Custom Properties):** `frontend/src/styles/base.css` y `frontend/src/styles/institution.css`.
- **Dirección visual definitiva:** Monocromático arquitectónico de alto contraste (blanco/negro invertidos en botones principales, grafito `#111113` en modo oscuro y blanco perla `#F5F5F7` en modo claro), conservando colores semánticos exclusivamente para estados funcionales.
- **Niveles de material:** **Nivel 1 Liquid Glass** · **Nivel 2 Light Glass** · **Nivel 3 Solid Surface**.

---

## 1. Paleta Cromática Definitiva (OpenLMS)

### 1.1 Modo Oscuro (`[data-theme="dark"]`)

| Rol | Token CSS | Valor definitivo | Contraste WCAG 2.2 AA/AAA |
| --- | --- | --- | --- |
| Fondo principal *(obligatorio)* | `--bg` | `#111113` | Base monocromática grafito |
| Superficie principal | `--surface` / `--solid-bg` | `#1A1A1E` | Nivel 3 Solid Surface |
| Header flotante (Liquid Glass) | `--liquid-bg` | `rgba(26, 26, 30, 0.86)` | Nivel 1 Liquid Glass |
| Superficies de cristal (Light Glass) | `--light-glass-bg` | `rgba(26, 26, 30, 0.84)` | Nivel 2 Light Glass |
| Controles secundarios | `--surface-secondary` / `--tint` | `rgba(36, 36, 41, 0.78)` | Botones secundarios, filtros, tiles |
| Texto principal | `--ink` / `--accent` | `#F5F5F7` | **17.46:1** sobre `#111113` · **15.86:1** sobre `#1A1A1E` (AAA) |
| Texto secundario | `--muted` / `--accent-soft` | `#B4B4BC` | **9.29:1** sobre `#111113` · **8.44:1** sobre `#1A1A1E` (AAA) |
| Placeholder | `--placeholder` | `#94949E` | **6.10:1** sobre `#151518` (AA+) |
| Bordes | `--border` | `rgba(255, 255, 255, 0.09)` | Separación limpia y discreta |
| Botón principal (fondo / texto / borde) | `--primary-bg` / `--primary-ink` / `--primary-border` | `#F5F5F7` / `#1D1D1F` / `rgba(255, 255, 255, 0.4)` | **15.46:1** (AAA) |

### 1.2 Modo Claro (`:root`)

| Rol | Token CSS | Valor definitivo | Contraste WCAG 2.2 AA/AAA |
| --- | --- | --- | --- |
| Fondo principal | `--bg` | `#F5F5F7` | Base blanco perla |
| Superficie principal | `--surface` / `--solid-bg` | `#FFFFFF` | Nivel 3 Solid Surface |
| Header flotante (Liquid Glass) | `--liquid-bg` | `rgba(255, 255, 255, 0.88)` | Nivel 1 Liquid Glass |
| Superficies de cristal (Light Glass) | `--light-glass-bg` | `rgba(255, 255, 255, 0.92)` | Nivel 2 Light Glass |
| Controles secundarios | `--surface-secondary` / `--tint` | `rgba(235, 235, 240, 0.85)` | Botones secundarios, filtros, tiles |
| Texto principal | `--ink` / `--accent` | `#1D1D1F` | **15.46:1** sobre `#F5F5F7` · **16.83:1** sobre `#FFFFFF` (AAA) |
| Texto secundario | `--muted` / `--accent-soft` | `#515154` | **7.35:1** sobre `#F5F5F7` · **8.00:1** sobre `#FFFFFF` (AAA) |
| Placeholder | `--placeholder` | `#6E6E73` | **5.07:1** sobre `#FFFFFF` (AA) |
| Bordes | `--border` | `rgba(0, 0, 0, 0.08)` | Separación limpia y discreta |
| Botón principal (fondo / texto / borde) | `--primary-bg` / `--primary-ink` / `--primary-border` | `#1D1D1F` / `#FFFFFF` / `rgba(0, 0, 0, 0.15)` | **16.83:1** (AAA) |

---

## 2. Colores Semánticos Funcionales

Reservados exclusivamente para comunicar estados funcionales e información crítica (siempre acompañados de texto o icono, nunca solo por color).

| Estado | Token | Modo Claro (texto / fondo) | Modo Oscuro (texto / fondo) |
| --- | --- | --- | --- |
| Éxito / Curso disponible | `--sem-success` / `--state-disponible` | `#1B7A3D` / `#EAF6EE` | `#30D158` / `rgba(48, 209, 88, 0.14)` |
| Error / Inscripción anulada | `--sem-error` / `--state-anulada` | `#C42B1C` / `#FDECEA` | `#FF6961` / `rgba(255, 105, 97, 0.14)` |
| Advertencia | `--sem-warning` | `#9A5B00` / `#FEF5E6` | `#FFD60A` / `rgba(255, 214, 10, 0.14)` |
| Información / Inscripción activa | `--sem-info` / `--state-activa` | `#0066CC` / `#EAF3FF` | `#64D2FF` / `rgba(100, 210, 255, 0.14)` |
| Curso cerrado / Finalizado | `--state-cerrado` / `--state-finalizado` | `#515154` | `#B4B4BC` / `#94949E` |

---

## 3. Arquitectura de Materiales (3 Niveles)

| Nivel | Material | Componentes | Tokens |
| --- | --- | --- | --- |
| **Nivel 1** | **Liquid Glass** | Header flotante centrado (`999px`), `.toast` | `--liquid-bg`, `--liquid-blur`, `--liquid-border`, `--liquid-rim`, `--shadow-liquid` |
| **Nivel 2** | **Light Glass** | Tarjetas del catálogo (`.offering`, `.card`), elementos destacados | `--light-glass-bg`, `--light-glass-blur`, `--light-glass-border`, `--light-glass-rim` |
| **Nivel 3** | **Solid Surface** | Formularios (`article:has(form)`), tablas administrativas (`article:has(table)`, `.scroll`), navegación lateral (`aside`), entradas de texto | `--solid-bg`, `--solid-border`, `--shadow-solid` |

---

## 4. Tipografía, Radios y Transiciones

- **Familia tipográfica (OpenLMS):**
  ```css
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", Inter, sans-serif;
  ```
- **Jerarquía:** `h1: clamp(38px, 5.5vw, 68px)` (`-0.038em`), `h2: clamp(26px, 3.6vw, 36px)`, `h3: 21px`, cuerpo `16px/1.6`, metadatos y tablas `14px` con `font-variant-numeric: tabular-nums`.
- **Radios:** `--radius-sm: 10px`, `--radius-md: 12px`, `--radius-lg: 16px`, `--radius-xl: 20px`, `--radius-pill: 999px`.
- **Transiciones:** `--transition-fast: 160ms ease`, `--transition-base: 220ms ease`; respeto completo a `prefers-reduced-motion` y `forced-colors`.

---

## 5. Acento Electric Blue (`#0040FF`), Motion Design y Licencias de Recursos

- **Uso estratégico de Electric Blue (`#0040FF`):**
  - Tokens: `--electric: #0040FF`, `--electric-soft`, `--electric-border`, `--electric-glow`.
  - Aplicado exclusivamente a reflejos Electric Glass de borde en tarjetas de cursos, barra indicadora de ocupación de vacantes (`.seat-meter-fill`), anillo de foco (`:focus-visible`) y trazos de énfasis en ilustraciones de estado (`StateIllustration.tsx`), preservando la base monocromática OpenLMS (`#111113` / `#F5F5F7`).
- **Motion Design (`motion` `^12.23.0` + `lucide-react`):**
  - Hero 3D interactivo (`Artwork.tsx`) con 4 capas flotantes independientes, parallax de cursor, reflejo de cristal y versión estática automática bajo `prefers-reduced-motion`.
  - Iconografía temática animada (`AnimatedIcon.tsx`) para Programación, Ciberseguridad, Bases de Datos, Inteligencia Artificial y Redes, activada únicamente al entrar en pantalla, en hover o foco.
  - Indicadores activos animados (`layoutId`) en header flotante y menú lateral del panel, además de transición Sol/Luna.
- **Procedencia y licencias de recursos visuales locales:**
  - `frontend/public/covers/cur001-programacion.webp` (`960×540`, ~26 KB) — Obra original generada para el proyecto (sin texto, libre de derechos de terceros).
  - `frontend/public/covers/cur002-ciberseguridad.webp` (`960×540`, ~19 KB) — Obra original generada para el proyecto.
  - `frontend/public/covers/cur003-bases-de-datos.webp` (`960×540`, ~14 KB) — Obra original generada para el proyecto.
  - `frontend/public/covers/cover-default.webp` (`960×540`, ~30 KB) — Obra original generada para cursos nuevos o de respaldo (`onError`).
  - `frontend/src/components/StateIllustration.tsx` y `AnimatedIcon.tsx` — Ilustraciones vectoriales SVG propias desarrolladas para el proyecto.
  - Iconografía de interfaz: `lucide-react` (licencia ISC).
