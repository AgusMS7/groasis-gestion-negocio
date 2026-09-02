# Diseño de Groasis

Este documento establece las decisiones de diseño de interfaz de usuario para Groasis. Define la estructura visual, los patrones de interacción y los principios de comunicación visual que guían la experiencia del cliente.

---

## Principios de diseño

### 1. Comunicación visual antes que texto

Cada elemento visual debe comunicar información sin depender de palabras. Los colores, iconos y badges transmiten estado, disponibilidad y jerarquía. El texto se usa solo cuando es estrictamente necesario. Se usa **Lucide React** para todos los iconos — no se usan emojis.

### 2. Sin fricción

El usuario debe poder encontrar y reservar un turno con la menor cantidad de clicks posible. Cada paso innecesario es una oportunidad de abandono.

### 3. Diseño invisible

Los bloques de interfaz no tienen bordes visibles ni separaciones marcadas. La línea de diseño es continua y limpia. El contenido fluye de forma natural sin que el usuario perciba la estructura técnica.

### 4. Responsive sin scroll horizontal

Toda la interfaz debe adaptarse a cualquier tamaño de pantalla sin generar scroll horizontal. Los bloques se reorganizan verticalmente en pantallas pequeñas.

### 5. Exploración opcional

El usuario puede reservar directamente si sabe qué quiere, o explorar opciones si no. Ambos caminos coexisten sin entrarse en conflicto.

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

**Sistema de colores del mapa:**

| Color | Significado |
|---|---|
| ● Verde `#27b32b` | Cumple todos los requisitos: servicios seleccionados + horario en el rango |
| ● Amarillo `#f1a600` | Cumple parcialmente: tiene horario pero no todos los servicios |
| ● Gris `#a0a0a0` | No coincide con los filtros, pero se muestra por si el usuario no encuentra opciones |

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
| La barbería lo tiene | Icono con ✓ (ej: ✂ ✓) |
| La barbería NO lo tiene | Icono con ✗ (ej: 🪒 ✗) |

**Servicios que la barbería ofrece pero el usuario NO seleccionó:**
- Se muestran sin ✓ ni ✗ (ej: 🖌)
- No se destacan ni se ocultan

**Sin texto explicativo.** Solo iconos y símbolos.

### Badge de disponibilidad

| Badge | Significado |
|---|---|
| ● Disponible | Hay turnos para los servicios seleccionados en el horario indicado |
| ● Disponible (parcial) | Hay turnos pero faltan servicios |
| Sin badge | No hay turnos disponibles en ese rango |

---

## Popup de reserva

### Estructura

```
┌─────────────────────────────────────────────────────────────────┐
│  Reservar en [Nombre barbería]                        [✕]      │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Servicios                                                      │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  ✂  Corte    $3.500    30 min        [✓]              │   │
│  │  🪒  Barba    $2.000    15 min        [✓]              │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  ¿Cuándo?                                                       │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  ◷  Día: [ HOY ▼ ]                                    │   │
│  │  ◷  Horario: [ Seleccionar turno ▼ ]                   │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  ¿Quién te atiende? (opcional)                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  ○  Cualquier barbero disponible                      │   │
│  │  ○  Juan (★ 4.9)                                     │   │
│  │  ○  Pedro (★ 4.7)                                    │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  ─────────────────────────────────────────────────────────────  │
│                                                                 │
│  RESUMEN                                                       │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  ◷ [Nombre barbería]                                   │   │
│  │  ✂ Corte + Barba                                      │   │
│  │  ◷ Hoy · ◷ 10:00                                      │   │
│  │  ○ Juan                                                │   │
│  │  ─────────────────────────────────────────────────────  │   │
│  │  $5.500 · 45 min                                       │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  ┌───────────────────────┐  ┌───────────────────────┐          │
│  │   Reservar en sitio   │  │   ↗ WhatsApp          │          │
│  └───────────────────────┘  └───────────────────────┘          │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Comportamiento

**Servicios:**
- Pre-seleccionados según lo que el usuario eligió en los filtros.
- El usuario puede agregar o quitar servicios.
- Cada servicio muestra precio y duración (configurados por el barbería).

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

## Paleta de colores

### Paleta del logo

| HEX | Color | Elemento |
|---|---|---|
| `#686766` | Gris metal | Navajas — acero, herramientas, barbería |
| `#227883` | Teal | Oasis — agua, calma, corazón de la marca |
| `#429b6e` | Verde | Planta — naturaleza, crecimiento, frescura |
| `#282f32` | Gris oscuro | Borde/texto — legible, profesional, marco del logo |

### Paleta oficial

#### Modo claro

| HEX | Color | Rol |
|---|---|---|
| `#144b53` | Teal oscuro | Primary / background dark |
| `#227883` | Teal medio | Primary |
| `#5ec0a3` | Menta claro | Accent / disponible |
| `#96d5c9` | Menta suave | Surface |
| `#baded5` | Menta muy claro | Background light |
| `#a0f9f9` | Cian brillante | Highlight |
| `#ff8d42` | Naranja cálido | Accent / dorado |
| `#ffc89a` | Durazno claro | Surface cálido |
| `#593c3c` | Marrón oscuro | Texto principal |
| `#ea1717` | Rojo | Error / destructive |
| `#f1a600` | Dorado/ámbar | Accent premium |
| `#27b32b` | Verde | Success / disponible |

#### Modo oscuro

| HEX | Color | Rol | Equivalente light |
|---|---|---|---|
| `#0a1a1a` | Teal muy oscuro | Background dark | `#baded5` |
| `#0f2424` | Teal oscuro profundo | Card / Surface 1 | `#ffffff` |
| `#153030` | Teal medio oscuro | Surface 2 / hover | `#f8f8f8` |
| `#1a3a3a` | Teal borde | Border | `#dcdeDA` |
| `#e0e0e0` | Gris cálido claro | Texto principal | `#593c3c` |
| `#a0a0a0` | Gris medio | Texto secundario | `#7a7a7a` |
| `#70e0b0` | Menta brillante | Accent / disponible | `#5ec0a3` |
| `#88c8a8` | Menta suave dark | Surface teal | `#96d5c9` |
| `#ffb866` | Naranja brillante | Accent dorado | `#ff8d42` |
| `#ffc080` | Durazno dark | Surface cálido | `#ffc89a` |
| `#ff5555` | Rojo brillante | Error / destructive | `#ea1717` |
| `#ffcc33` | Dorado brillante | Accent premium | `#f1a600` |
| `#55dd55` | Verde brillante | Success / disponible | `#27b32b` |

### Uso por categoría

| Categoría | Light | Dark | Notas |
|---|---|---|---|
| Background | `#baded5` | `#0a1a1a` | Light: menta muy claro / Dark: teal muy oscuro |
| Card | `#ffffff` | `#0f2424` | Light: blanco / Dark: teal oscuro profundo |
| Primary | `#144b53`, `#227883` | `#153030`, `#1a3a3a` | Teal — evoca oasis, agua, calma |
| Accent | `#ff8d42`, `#f1a600` | `#ffb866`, `#ffcc33` | Naranja/dorado — elegancia barbería |
| Disponibilidad | `#27b32b`, `#f1a600`, `#ea1717` | `#55dd55`, `#ffcc33`, `#ff5555` | Semáforo — más brillante en dark |
| Superficies | `#baded5`, `#96d5c9`, `#ffc89a` | `#1a3a3a`, `#88c8a8`, `#ffc080` | Fondos suaves |
| Texto | `#593c3c` | `#e0e0e0` | Light: marrón oscuro / Dark: gris cálido claro |
| Error | `#ea1717` | `#ff5555` | Rojo — más brillante en dark para contraste |
| Highlight | `#a0f9f9` | `#b8fafa` | Cian brillante — se mantiene en ambos modos |

### Principios de dark mode aplicados

1. **Sin negro puro.** El background `#0a1a1a` tiene tinte teal, no es #000000
2. **Texto off-white.** `#e0e0e0` en lugar de #ffffff para reducir fatiga visual
3. **Elevación por luminosidad.** Superficies más altas = más claras (no más oscuras)
4. **Aumento de saturación.** Los colores de disponibilidad son más brillantes en dark
5. **Superficies con tinte.** Las superficies dark mantienen el tinte teal de la marca
6. **Contraste WCAG.** Todos los pares texto/superficie pasan AA (4.5:1 mínimo)

---

## Tipografía

### Fuentes seleccionadas

| Fuente | Uso | Google Fonts |
|---|---|---|
| **Rubik** | Logotipo / títulos principales | Sí |
| **Fira Sans Condensed** | Subtítulos / headings | Sí |
| **Telex** | Cuerpo de texto / UI | Sí |

### Jerarquía tipográfica

| Nivel | Fuente | Peso | Uso |
|---|---|---|---|
| H1 | Rubik | Bold (700) | Títulos de página |
| H2 | Rubik | Medium (500) | Subtítulos de sección |
| H3 | Fira Sans Condensed | Regular (400) | Subtítulos menores |
| Body | Telex | Regular (400) | Texto de la app |
| Small | Telex | Regular (400) | Labels, captions, metadata |
| Button | Fira Sans Condensed | Medium (500) | Botones, CTAs |

### Características de cada fuente

| Fuente | Estilo | Por qué funciona |
|---|---|---|
| Rubik | Geométrica, redondeada | Moderna, friendly, tiene presencia en bold |
| Fira Sans Condensed | Condensada, limpia | Eficiente, buena para headings, ocupa menos espacio |
| Telex | Monoespaciada suave | Unique, tech, legible a tamaños pequeños |

---

## Sistema de icons

### Librería: Lucide React

Se utiliza **Lucide React** como librería de iconos. Es la recomendada por shadcn/ui, ligera, mantenida y con buena cobertura.

```bash
npm install lucide-react
```

### Servicios

| Servicio | Icono Lucide | Nombre |
|---|---|---|
| Corte | ✂️ | `Scissors` |
| Barba | 🪒 | `Razor` |
| Color | 💇 | `Paintbrush` |
| Uñas | 💅 | `Hand` |
| Facial | 🧖 | `Sparkles` |
| Cejas | ✨ | `Star` |

### Disponibilidad

| Estado | Icono Lucide | Nombre | Color |
|---|---|---|---|
| Disponible | ● | `Circle` | `#27b32b` |
| Parcial | ● | `Circle` | `#f1a600` |
| No disponible | ● | `Circle` | `#ea1717` |

### Acciones

| Acción | Icono Lucide | Nombre |
|---|---|---|
| Reservar | → | `ArrowRight` |
| WhatsApp | 💬 | `MessageCircle` |
| Calendario | 📅 | `Calendar` |
| Reloj | 🕐 | `Clock` |
| Estrella | ⭐ | `Star` |
| Ubicación | 📍 | `MapPin` |
| Cerrar | ✕ | `X` |
| Editar | ✏️ | `Pencil` |
| Eliminar | 🗑️ | `Trash2` |
| Agregar | + | `Plus` |
| Buscar | 🔍 | `Search` |
| Filtrar | 🔽 | `SlidersHorizontal` |
| Ordenar | ↕️ | `ArrowUpDown` |
| Menu | ☰ | `Menu` |
| Configuración | ⚙️ | `Settings` |
| Usuario | 👤 | `User` |
| Notificación | 🔔 | `Bell` |
| Volver | ← | `ArrowLeft` |
| Expandir | ⬇️ | `ChevronDown` |
| Colapsar | ⬆️ | `ChevronUp` |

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

## Decisiones de diseño confirmadas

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

---

## Nota para ejecución

Este documento define la estructura y la lógica del diseño. Los detalles visuales finales (tipografía exacta, espaciados, animaciones, sombras, bordes de radius) serán determinados por el agente de ejecución en coordinación con el sistema de componentes shadcn/ui.

El agente de ejecución debe:

1. Respetar la estructura de 4 bloques.
2. Mantener el sistema de colores de disponibilidad.
3. Implementar los sliders de rango para día y horario.
4. Crear las cards con el sistema de iconos ✓/✗.
5. Implementar el popup de reserva con resumen en tiempo real.
6. Garantizar responsive sin scroll horizontal.
7. Mantener la línea de diseño invisible (sin bordes entre bloques).
8. Usar **Lucide React** para todos los iconos (no emojis).
9. No usar emojis en ninguna parte de la interfaz — usar iconos de Lucide React.
