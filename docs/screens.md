# Screen Spec de Groasis — Pantallas y Flujos de Usuario

Este documento define **qué pantallas existen, qué muestran y cómo se componen** (estructura, bloques, componentes que participan, estados y flujos). Es la referencia que el frontend consume para ensamblar la UI.

> **Relación con `design.md` (System Design Spec):** este archivo describe **la estructura de las pantallas**. El **look** — tokens de color, tipografía, radios, sombras, espaciados, estados de componentes, animaciones — vive en `docs/design.md`. Las pantallas **referencian** los componentes y tokens definidos ahí, y nunca hardcodean valores de diseño.
>
> **Nota de alcance:** este documento se extrajo del `design.md` original. La nomenclatura hace referencia a "barberías"; si el producto se redefine como multi-vertical (agenda de servicios en general), este archivo se actualiza solo en terminología, no en estructura.

---

## Mapa de pantallas

| # | Pantalla | Ruta sugerida | Rol de acceso | Estado |
|---|----------|---------------|---------------|--------|
| 1 | Pantalla principal del cliente (exploración + reserva) | `/` | Público | Definida en este doc |
| 2 | Popup de reserva | overlay sobre `/` | Público | Definida en este doc |
| 3 | Dashboard del negocio (Fase 1) | `/{tenant}/dashboard` | Autenticado + tenant | Planificada (Fase 1) |
| 4 | CRUD de servicios/horarios (Fase 1) | `/{tenant}/settings` | Autenticado + tenant | Planificada (Fase 1) |
| 5 | Agenda visual semana/día (Fase 1) | `/{tenant}/agenda` | Autenticado + tenant | Planificada (Fase 1) |

> Las pantallas 3-5 pertenecen a Fase 1 (CRUD de dominio + agenda) y se especificarán con sus **contratos de datos** cuando se defina el scaffold de modelos/RLS/queries. Este documento mantiene la única pantalla públicada del cliente (1 y su popup 2) detallada.

---

## Principios de diseño (aplican a todas las pantallas)

Estos principios viven en `docs/design.md` como reglas del sistema. Se listan aquí solo como recordatorio de contexto para quien diseña pantallas:

1. **Comunicación visual antes que texto** — colores, iconos y badges transmiten estado; el texto solo si es estrictamente necesario. **Material Symbols Outlined** para todos los iconos (nunca emojis). Ver sistema de iconos en `docs/design.md` §7.
2. **Sin fricción** — encontrar y reservar con la menor cantidad de clicks posible.
3. **Diseño invisible** — sin bordes visibles ni separaciones marcadas entre bloques; la separación se logra con espacio en blanco.
4. **Responsive sin scroll horizontal** — los bloques se reorganizan verticalmente en pantallas pequeñas.
5. **Exploración opcional** — reservar directo si se sabe qué se quiere, o explorar; ambos caminos coexisten.

---

## Pantalla principal del cliente

### Estructura de bloques (desktop)

La pantalla principal se divide en 4 bloques:

```
┌─────────────────────────┬─────────────────────────────────────┐
│                         │                                     │
│  FILTROS                │  MAPA                               │
│  Servicios + Sliders    │  [pins con colores de disponibilidad]│
│                         │                                     │
├─────────────────────────┼─────────────────────────────────────┤
│                         │                                     │
│  MEJOR OPCIÓN           │  RESULTADOS                         │
│  Card destacada         │  Cards + filtros de ordenamiento    │
│                         │                                     │
└─────────────────────────┴─────────────────────────────────────┘
```

**Regla clave:** Los bloques son invisibles. No hay bordes, sombras ni separadores entre ellos. La separación se logra mediante espacio en blanco y jerarquía visual.

---

### Bloque 1: Filtros (izquierda superior)

**Contenido:**

| Elemento | Tipo | Descripción |
|---|---|---|
| Servicios | Checklist vertical | Todos los servicios que ofrece el negocio (configurados por el profesional) |
| Slider de día | Rango | Desde (hoy, mañana, etc.) hasta (sin límite). El usuario define el rango o lo deja en todos |
| Slider de horario | Rango | Desde 00:00 hasta 23:59. El usuario define el rango o lo deja en todos |

**Comportamiento:**
- Los filtros son opcionales. Si el usuario no los usa, se muestran todas las opciones.
- Los sliders filtran en tiempo real sobre el mapa y las cards.
- Los servicios se muestran como ítems de checklist con icono y nombre.

**Responsive:** En pantallas pequeñas, los filtros se apilan verticalmente sobre el mapa.

---

### Bloque 2: Mapa (derecha superior)

**Contenido:**

| Elemento | Descripción |
|---|---|
| Mapa | Ocupa toda la disponible del bloque |
| Pins | Marcadores de cada barbería con color que indica disponibilidad |
| Tooltip | Al hacer hover/click en un pin, muestra nombre y rating |

**Sistema de colores del mapa (semáforo de disponibilidad):**

| Color | Significado |
|---|---|
| Verde | Cumple todos los requisitos: servicios seleccionados + horario en el rango |
| Amarillo | Cumple parcialmente: tiene horario pero no todos los servicios |
| Gris | No coincide con los filtros, pero se muestra por si el usuario no encuentra opciones |

> Los valores hex exactos de estos colores son tokens semánticos (success / warning / neutral) definidos en `docs/design.md` — ver tabla de tokens de disponibilidad.

**Comportamiento:**
- El mapa se actualiza cuando el usuario ajusta servicios o sliders.
- Los pins se reorganizan según la disponibilidad calculada.
- Al hacer click en un pin, se resalta la card correspondiente en los resultados.

**Responsive:** En pantallas pequeñas, el mapa ocupa la parte superior completa.

---

### Bloque 3: Mejor opción (izquierda inferior)

**Contenido:**

| Elemento | Tipo | Descripción |
|---|---|---|
| Badge | Estático | "★ Mejor opción para vos" |
| Nombre | Variable | Nombre de la barbería |
| Rating | Variable | Estrella + número + cantidad de reseñas |
| Servicios | Variable | Iconos de servicios que ofrece, destacando los que el usuario seleccionó |
| Horario | Variable | Rango general de horarios del negocio |
| Disponibilidad | Variable | Badge verde o amarillo con indicador de disponibilidad |
| Botón | Estático | "Reservar" |

**Comportamiento:**
- Se muestra la barbería con mayor rating que cumple PERFECTAMENTE con los requisitos.
- Si ninguna cumple perfectamente, se muestra la que más se aproxima (amarillo).
- La card es clickeable y abre el popup de reserva.

**Responsive:** En pantallas pequeñas, se muestra debajo del mapa antes de la lista de resultados.

---

### Bloque 4: Resultados (derecha inferior)

**Contenido:**

| Elemento | Tipo | Descripción |
|---|---|---|
| Filtros de ordenamiento | Estático | "Ordenar: [Rating ▼] [Precio ▼]" |
| Sección verde | Dinámico | Cards que cumplen todos los requisitos |
| Sección amarilla | Dinámico | Cards que cumplen parcialmente |
| Sección gris | Dinámico | Cards que no cumplen (opciones alternativas) |

**Comportamiento:**
- Las cards se organizan por secciones de color.
- El usuario puede ordenar por rating o precio dentro de cada sección.
- Las secciones se muestran solo si tienen contenido.

**Responsive:** En pantallas pequeñas, las cards se apilan verticalmente.

---

## Cards de barberías

### Estructura de la card

```
┌─────────────────────────────────────────────────────┐
│  Nombre de la barbería             ★ 4.8 (124)     │
│                                                     │
│  ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐    │
│  │ ✂  ✓ │ │ 🪒 ✓ │ │ 🖌   │ │ ✋   │ │ ✦   │    │
│  │Corte │ │Barba │ │Color │ │ Uñas │ │Facial│    │
│  └──────┘ └──────┘ └──────┘ └──────┘ └──────┘    │
│                                                     │
│  ◷ 09:00 - 18:00   ● Disponible                    │
│                                                     │
│  ┌─────────────────────────────────────────────┐   │
│  │                 Reservar                    │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
└─────────────────────────────────────────────────────┘
```

> **Nota:** Las illustraciones de la card y del popup usan emojis para representar iconos en este doc de estructura; **la implementación usa Material Symbols Outlined** (no emojis). Ver sistema de iconos en `docs/design.md` §7.

### Información estática vs. variable

| Elemento | Tipo | Descripción |
|---|---|---|
| Nombre | Variable | Nombre del negocio |
| Rating | Variable | Estrella + número + reseñas (viene de Google Maps) |
| Servicios | Variable | Iconos de todos los servicios que ofrece el negocio |
| Horario general | Variable | Rango de horarios del negocio |
| Badge de disponibilidad | Variable | Indica si hay turnos disponibles |
| Botón "Reservar" | Estático | Siempre visible, siempre igual |

### Comunicación visual de servicios

**Servicios que el usuario seleccionó:**

| Situación | Visual |
|---|---|
| La barbería lo tiene | Icono con ✓ (ej: corte ✓) |
| La barbería NO lo tiene | Icono con ✗ (ej: barba ✗) |

**Servicios que la barbería ofrece pero el usuario NO seleccionó:**
- Se muestran sin ✓ ni ✗.
- No se destacan ni se ocultan.

**Sin texto explicativo.** Solo iconos y símbolos.

### Badge de disponibilidad

| Badge | Significado |
|---|---|
| Disponible | Hay turnos para los servicios seleccionados en el horario indicado |
| Disponible (parcial) | Hay turnos pero faltan servicios |
| Sin badge | No hay turnos disponibles en ese rango |

---

## Popup de reserva

### Estructura

```
┌─────────────────────────────────────────────────────────────────┐
│  Reservar en [Nombre barbería]                        [✕]      │
├─────────────────────────────────────────────────────────────────┤
│  Servicios                                                      │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  ✂  Corte    $3.500    30 min        [✓]              │   │
│  │  🪒  Barba    $2.000    15 min        [✓]              │   │
│  └─────────────────────────────────────────────────────────┘   │
│  ¿Cuándo?                                                       │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  ◷  Día: [ HOY ▼ ]                                    │   │
│  │  ◷  Horario: [ Seleccionar turno ▼ ]                   │   │
│  └─────────────────────────────────────────────────────────┘   │
│  ¿Quién te atiende? (opcional)                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  ○  Cualquier barbero disponible                      │   │
│  │  ○  Juan (★ 4.9)                                     │   │
│  │  ○  Pedro (★ 4.7)                                    │   │
│  └─────────────────────────────────────────────────────────┘   │
│  RESUMEN                                                       │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  ◷ [Nombre barbería]                                   │   │
│  │  ✂ Corte + Barba                                      │   │
│  │  ◷ Hoy · ◷ 10:00                                      │   │
│  │  ○ Juan                                                │   │
│  │  ─────────────────────────────────────────────────────  │   │
│  │  $5.500 · 45 min                                       │   │
│  └─────────────────────────────────────────────────────────┘   │
│  ┌───────────────────────┐  ┌───────────────────────┐          │
│  │   Reservar en sitio   │  │   ↗ WhatsApp          │          │
│  └───────────────────────┘  └───────────────────────┘          │
└─────────────────────────────────────────────────────────────────┘
```

### Comportamiento

**Servicios:**
- Pre-seleccionados según lo que el usuario eligió en los filtros.
- El usuario puede agregar o quitar servicios.
- Cada servicio muestra precio y duración (configurados por la barbería).

**Día y horario:**
- Independiente de los filtros principales.
- El usuario puede cambiar el día y horario sin afectar los filtros de la pantalla principal.
- Los turnos disponibles se cargan según el día seleccionado.

**Barbero:**
- Opcional. Solo se muestra si la barbería lo permite.
- Por defecto: "Cualquier barbero disponible".
- Si el usuario elige un barbero específico, se filtran los turnos de ese barbero.

**Resumen:**
- Se actualiza en tiempo real a medida que el usuario completa los datos.
- Muestra: barbería, servicios, día, hora, barbero, precio total, duración total.

**Botones finales:**
- **Reservar en sitio:** Botón primario. Completa la reserva dentro de Groasis.
- **WhatsApp:** Botón secundario. Envía un mensaje pre-armado a la barbería.

---

## Selector de rango de día

### Estructura

```
┌─────────────────────────────────────────────────────┐
│  Día                                                │
│                                                     │
│  ┌─────────────────────────────────────────────┐   │
│  │  ●━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━○    │   │
│  │  Hoy                                  Sin límite │
│  └─────────────────────────────────────────────┘   │
│                                                     │
└─────────────────────────────────────────────────────┘
```

> **Nota:** El slider de doble rango (día y horario) es un **componente custom** — no existe un slider doble listo en la base de componentes. Se definirá como componente propio del sistema de diseño (ver `docs/design.md`, especificación de componentes custom).

### Comportamiento

| Acción | Resultado |
|---|---|
| Ambos extremos en default | Muestra todos los turnos disponibles (sin filtro de día) |
| Punto izquierdo en "Hoy", derecho en "Sin límite" | Muestra desde hoy en adelante |
| Ambos puntos en el mismo día | Muestra solo ese día |
| Rango personalizado | Muestra turnos dentro de ese rango |

**Sin límite** significa que no hay tope superior. El usuario puede ver turnos de cualquier día en el futuro.

---

## Selector de rango de horario

### Estructura

```
┌─────────────────────────────────────────────────────┐
│  Horario                                            │
│                                                     │
│  ┌─────────────────────────────────────────────┐   │
│  │  ○━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  │   │
│  │  00:00                                23:59  │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
└─────────────────────────────────────────────────────┘
```

### Comportamiento

| Acción | Resultado |
|---|---|
| Ambos extremos en default | Muestra todos los turnos (sin filtro de horario) |
| Rango personalizado | Muestra turnos dentro de esa franja horaria |

---

## Responsive design

### Breakpoints

| Tamaño | Breakpoint | Comportamiento |
|---|---|---|
| Desktop | ≥1024px | Layout de 4 bloques (2x2) |
| Tablet | 768px - 1023px | Filtros + mapa arriba, resultados abajo |
| Móvil | <768px | Todo apilado verticalmente |

### Comportamiento por tamaño

**Desktop (≥1024px):**
```
┌─────────────────┬─────────────────────────┐
│ FILTROS         │ MAPA                    │
├─────────────────┼─────────────────────────┤
│ MEJOR OPCIÓN    │ RESULTADOS              │
└─────────────────┴─────────────────────────┘
```

**Tablet (768px - 1023px):**
```
┌───────────────────────────────────────────┐
│ FILTROS                                  │
├───────────────────────────────────────────┤
│ MAPA                                     │
├───────────────────────────────────────────┤
│ MEJOR OPCIÓN                             │
├───────────────────────────────────────────┤
│ RESULTADOS                               │
└───────────────────────────────────────────┘
```

**Móvil (<768px):**
```
┌───────────────────────────────────────────┐
│ SERVICIOS                                │
├───────────────────────────────────────────┤
│ SLIDERS                                  │
├───────────────────────────────────────────┤
│ MAPA                                     │
├───────────────────────────────────────────┤
│ MEJOR OPCIÓN                             │
├───────────────────────────────────────────┤
│ RESULTADOS                               │
└───────────────────────────────────────────┘
```

### Reglas de responsive

1. **Sin scroll horizontal.** Nunca. En ningún tamaño.
2. **Bloques invisibles.** No hay bordes ni separadores visibles en ningún breakpoint.
3. **Jerarquía por espacio.** La separación entre bloques se logra con espacio en blanco, no con líneas.
4. **Cards horizontales.** En desktop, las cards de resultados pueden mostrarse en fila. En móvil, se apilan.
5. **Slider completo.** Los sliders siempre muestran todo su rango, sin importar el tamaño de pantalla.

---

## Flujo del usuario

### Flujo principal (reserva rápida)

```
1. Entra a la app
2. Selecciona servicios (opcional)
3. Ajusta sliders de día/horario (opcional)
4. Ve el mapa con pins de disponibilidad
5. Ve la mejor opción (card destacada)
6. Ve cards de resultados
7. Toca "Reservar" en una card
8. Se abre popup de reserva
9. Confirma servicios, elige día/horario/barbero
10. Toca "Reservar en sitio" o "WhatsApp"
11. Reserva confirmada
```

### Flujo alternativo (exploración)

```
1. Entra a la app
2. No selecciona servicios
3. No ajusta sliders
4. Ve todas las barberías en el mapa
5. Explora opciones
6. Selecciona una card
7. Toca "Reservar"
8. Se abre popup
9. Selecciona servicios dentro del popup
10. Elige día/horario
11. Reserva
```

---

## Decisiones de diseño confirmadas (pantallas / UX)

| Decisión | Opción elegida | Alternativas descartadas |
|---|---|---|
| Layout principal | 4 bloques invisibles | Sidebar + contenido, tabs, acordeones |
| Comunicación de disponibilidad | Colores (semáforo) | Texto, badges numéricos, icons sin color |
| Filtros | Sliders de rango | Date picker, dropdown, botones por día |
| Cards de servicios | Iconos con ✓/✗ | Checklist con texto, toggles |
| Reserva | Popup/modal | Navegación a nueva página, drawer lateral |
| Botones de reserva | Dos botones (sitio + WhatsApp) | Un solo botón, menú desplegable |
| Ordenamiento | Toggle rating/precio | Dropdown, tabs |
| Responsive | Apilamiento vertical | Scroll horizontal, layout alternativo |