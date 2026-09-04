# GROASIS [OS] — Design System

> **Versión definitiva del sistema de diseño de Groasis.**
> Fuente: `stitch-design.md` (identidad elegida por el usuario, prioridad absoluta).
> Cancela y reemplaza por completo la spec de diseño anterior (paleta teal/menta, tipografía Rubik/Fira Sans Condensed/Telex, iconos Lucide React). Esas decisiones quedan descartadas.
>
> Sistema de diseño "Ateliers de Autor & Cuidado Botánico".
> Variante tipográfica: **Neo-Swiss Atelier**.
>
> **Relación con pantallas:** este documento define el *look* (tokens, componentes, animación). Las **pantallas / estructura / UX** viven en `docs/screens.md`, que referencia este sistema sin duplicar sus valores.

---

## 1. Filosofía visual

- Estética **editorial de lujo / clínica-botánica**: tipografía display expresiva (Syne) combinada con serif itálica (Newsreader) y datos técnicos en monoespaciada (Space Mono).
- Superficies **planas, sin bordes** (`border: none` en todo componente) — la profundidad se logra únicamente con `box-shadow` y cambios de `background-color`.
- **Cero elementos redondeados**, sin excepciones: todo control usa `rounded-sm` (4px) como máximo, o `rounded-none`. Ningún componente del sistema —incluidos switches, indicadores o avatares— usa `rounded-full`.
- Soporta **modo claro y oscuro** mediante variables CSS conmutadas por clase (`.light` / `.dark`) en el elemento raíz. Cada modo tiene una única fuente de verdad para sus tokens.
- Microcopy en **mayúsculas + tracking amplio** para elementos de sistema (labels, badges, metadatos), contrastando con títulos en itálica elegante para nombres propios.

---

## 2. Sistema de color (CSS Custom Properties)

Todo el color se gestiona vía variables en `:root` (modo oscuro) y `html.light` (modo claro). Cada modo se define **una sola vez**; no debe existir más de un bloque de variables por tema. Nunca se usan valores hex directamente en los componentes: siempre `var(--token)`.

### 2.1 Modo oscuro (`:root`, default)

| Token | Valor | Uso |
|---|---|---|
| `--bg-main` | `#070d16` | Fondo general de la página |
| `--bg-header` | `rgba(7,13,22,0.88)` | Header con blur |
| `--bg-surface` | `#0a121e` | Tarjetas / superficies elevadas |
| `--bg-surface-elevated` | `#0e1826` | Superficies con más énfasis |
| `--bg-sunken` | `#09111c` | Cajas hundidas (inputs, chips) |
| `--bg-sunken-inner` | `#060b13` | Nivel más hundido aún |
| `--bg-hover-surface` | `#0f1c2d` | Hover sobre superficies |
| `--bg-footer` | `#050910` | Footer |
| `--text-main` | `#dbe3f4` | Texto principal |
| `--text-muted` | `#64748b` | Texto secundario / metadatos |
| `--text-secondary` | `#94a3b8` | Texto intermedio |
| `--primary` | `#d4a359` | Color de marca (dorado/ámbar) |
| `--primary-hover` | `#e5b76c` | Hover de primary |
| `--primary-dim` | `rgba(212,163,89,0.15)` | Fondos tenues de marca |
| `--on-primary` | `#070d16` | Texto/iconos sobre fondo primary |
| `--accent-live` | `#9afcd5` | Verde menta — estados "en vivo"/disponibilidad |
| `--accent-live-bg` | `rgba(154,252,213,0.12)` | Fondo tenue del accent |

### 2.2 Modo claro (`html.light`) — paleta botánica, única versión válida

| Token | Valor |
|---|---|
| `--bg-main` | `#edf5f1` |
| `--bg-header` | `rgba(237,245,241,0.92)` |
| `--bg-surface` | `#ffffff` |
| `--bg-surface-elevated` | `#f4faf6` |
| `--bg-sunken` | `#e3ede7` |
| `--bg-sunken-inner` | `#dae7df` |
| `--bg-hover-surface` | `#ffffff` |
| `--bg-footer` | `#e2ece6` |
| `--text-main` | `#0e1e17` |
| `--text-muted` | `#536960` |
| `--text-secondary` | `#314b40` |
| `--primary` | `#c69246` |
| `--primary-hover` | `#b88636` |
| `--primary-dim` | `rgba(198,146,70,0.18)` |
| `--on-primary` | `#ffffff` |
| `--accent-live` | `#0284c7` |
| `--accent-live-bg` | `rgba(2,132,199,0.12)` |

**Regla de diseño clave:** el acento "live" cambia de familia de color entre temas (menta en oscuro → azul en claro) para mantener contraste y legibilidad, no solo luminosidad. El resto de tokens (`--primary`, superficies, texto) sí mantienen la misma identidad tonal entre modos — dorado/ámbar como constante de marca, verde botánico como base de fondo en claro.

### 2.3 Sombras — misma jerarquía proporcional en ambos modos

Los tres niveles de sombra mantienen siempre la misma relación relativa entre sí (`sunken` es la más marcada por ser inset, `dropdown` es la de mayor alcance); lo único que cambia entre temas es el color base y la intensidad absoluta, nunca el orden de profundidad:

```css
/* Oscuro — sombra en negro puro */
--shadow-surface:  0 4px 16px rgba(0,0,0,0.45);
--shadow-sunken:   inset 0 2px 6px rgba(0,0,0,0.65);
--shadow-dropdown: 0 10px 30px rgba(0,0,0,0.70);

/* Claro — sombra tintada con el tono de texto principal */
--shadow-surface:  0 4px 18px rgba(14,30,23,0.06);
--shadow-sunken:   inset 0 1px 4px rgba(14,30,23,0.09);
--shadow-dropdown: 0 12px 30px rgba(14,30,23,0.14);
```

Proporción fija a respetar al crear nuevos niveles: `sunken ≈ surface × 1.4`, `dropdown ≈ surface × 2` (en intensidad de opacidad), en ambos modos.

### 2.4 Mapa (SVG decorativo)

Tokens dedicados: `--map-bg`, `--map-block`, `--map-road`, `--map-road-subtle`, `--map-vignette` (radial-gradient de viñeta). Se ajustan por tema siguiendo la misma paleta de fondo/superficie de cada modo.

---

## 3. Tipografía

4 familias, cada una con un rol semántico fijo. Google Fonts: `Newsreader`, `Plus Jakarta Sans`, `Space Mono`, `Syne`, más `Material Symbols Outlined` para iconografía.

| Clase utilitaria | Familia | Peso/Estilo | Uso |
|---|---|---|---|
| `.font-serif-cormorant` | Syne | 700, `letter-spacing: -0.03em` | Titulares grandes (H1/H2) |
| `.font-serif-playfair` | Newsreader | 400 itálica, `letter-spacing: 0.005em` | Palabra(s) de énfasis dentro de un titular, en `--primary`, a `1.12em` |
| `.font-cinzel` | Syne | 800, `letter-spacing: 0.14em` | Logotipo / wordmark |
| `.font-syne` | Syne | 700 | Uso general display |
| `.font-mono-tech` | Space Mono | `letter-spacing: -0.02em` | Datos técnicos: precios, horas, labels de sistema, coordenadas, badges |
| `.font-sans-app` | Plus Jakarta Sans | `letter-spacing: -0.01em` | Cuerpo de texto / UI general (fuente base del `<body>`) |

**Patrón de titular compuesto** (obligatorio para todo H1/H2 de sección):
```html
<h2 class="font-serif-cormorant ...">
  Texto normal <span class="italic font-serif-playfair text-[var(--primary)] font-normal text-[1.12em]">Texto énfasis</span>
</h2>
```

**Escala tipográfica** (mobile → desktop):
- H1 hero: `text-3xl sm:text-[38px] lg:text-[42px]`, `leading-tight` / `leading-[46px]`
- H2 sección: `text-3xl sm:text-[40px] lg:text-[44px]`
- H3 tarjeta de listado: `text-[20px] sm:text-[23px]`
- Cuerpo: `text-[11.5px]` a `text-[13.5px]`
- Micro/labels mono: `text-[8px]` a `text-[10.5px]`, siempre `uppercase`, `tracking-[0.14em]` a `tracking-[0.28em]`

---

## 4. Espaciado y layout

- Contenedor máximo: `max-w-max-width` (`88rem`), centrado con `mx-auto`, padding horizontal `px-4 sm:px-6 lg:px-12`.
- Grid maestro: `grid-cols-1 xl:grid-cols-12`, con secciones en proporción `5/7` y `7/5` alternadas — ritmo asimétrico, nunca columnas iguales.
- Gaps: `gap-8 xl:gap-12` entre secciones mayores; `gap-2` a `gap-4` en agrupaciones internas.
- Header fijo: `h-20`, `fixed top-0`, `z-50`, `backdrop-blur-xl`. El contenido principal compensa con `pt-28 lg:pt-32`.
- Radios de borde: `rounded-sm` (4px) como máximo en toda la interfaz; `rounded-none` en indicadores, badges y checkboxes. **No existe ningún componente con `rounded-full` o `rounded-lg/xl`.**

---

## 5. Regla de agrupación: las secciones no llevan caja

Regla estructural obligatoria:

- Los bloques macro de una página (encabezados de sección tipo `01 // Nombre de Sección`) **nunca** reciben `surface-card`, fondo propio ni sombra. Quedan transparentes sobre `--bg-main`.
- La separación entre secciones se logra solo con espaciado (`gap-8 xl:gap-12`, `pt-4 xl:pt-8`), un encabezado en `font-mono-tech uppercase tracking-[0.2em]`, y opcionalmente un separador de texto (`·`, `|`). Nunca con `border`, contenedor redondeado, ni cambio de `background-color` a nivel de sección.
- Solo el **contenido atómico** dentro de una sección recibe tratamiento de caja: una tarjeta de resumen, una fila de servicio, un ítem de listado, un slot horario. El componente que agrupa varias de estas piezas se mantiene siempre transparente.
- Al agregar una sección nueva: no envolverla en `surface-card` para "darle cuerpo". La caja va en sus elementos internos, no en el contenedor.

---

## 6. Componentes y patrones

### 6.1 `surface-card` / `surface-card-interactive`
```css
.surface-card {
  background-color: var(--bg-surface);
  border: none;
  box-shadow: var(--shadow-surface);
  transition: background-color .2s cubic-bezier(0.16,1,0.3,1),
              box-shadow .2s cubic-bezier(0.16,1,0.3,1),
              transform .2s cubic-bezier(0.16,1,0.3,1);
}
.surface-card-interactive:hover {
  background-color: var(--bg-hover-surface);
  transform: translateY(-2px);
  box-shadow: var(--shadow-dropdown);
}
```
Toda propiedad que cambia en el mismo hover comparte **duración y curva de easing** (`.2s cubic-bezier(0.16,1,0.3,1)`), de modo que el fondo, la sombra y la elevación resuelven en el mismo instante — un solo movimiento, no varios desincronizados. Toda tarjeta clickeable se eleva 2px al hover; nunca cambia de borde (no hay bordes) ni de radio.

### 6.2 `surface-sunken-box`
Caja con sombra **interior** (`--shadow-sunken`) sobre `--bg-sunken-inner`. Se usa para inputs, chips de filtro, badges de datos — comunica "hundido en la superficie", en contraste con `surface-card` que "flota".

### 6.3 Checkboxes personalizados
`<input class="peer sr-only">` + `<div>` cuadrado (`rounded-none`) que se rellena con `--primary` y revela un ícono `check` vía `peer-checked:opacity-100`. Checkbox nativo oculto, control 100% visual, siempre cuadrado.

### 6.4 Chips / botones de selección (fecha, slots horarios)
Inactivo: `bg-[var(--bg-sunken)] text-[var(--text-muted)]`.
Activo: `bg-[var(--primary)] text-[var(--on-primary)]` + `shadow-sm`.
Transición uniforme `.2s cubic-bezier(0.16,1,0.3,1)` en color y fondo, igual que las tarjetas.

### 6.5 Slider doble de rango horario
Dos `<input type="range">` superpuestos y transparentes (`opacity-0`) controlan el estado; el track relleno y los thumbs se dibujan aparte como elementos posicionados en `%`. Thumbs diferenciados por color según extremo (`--accent-live` inicio, `--primary` fin), cuadrados de 14px con esquina `rounded-sm`, nunca circulares.

### 6.6 Botón primario (CTA principal)
```html
class="h-11 sm:h-12 rounded-none bg-[var(--primary)] text-[var(--on-primary)]
hover:bg-[var(--primary-hover)] font-mono-tech uppercase tracking-[0.16em] font-bold
flex items-center justify-between shadow-lg cursor-pointer"
```
Estructura fija: ícono + texto a la izquierda, precio a la derecha, una sola fila `justify-between`. Siempre `rounded-none`. El ícono lleva micro-animación en hover (`translate-x-0.5 -translate-y-0.5`), con la misma duración `.2s` que el resto del sistema.

### 6.7 Tarjetas de listado (ítems)
Estructura repetida: número de orden en caja `w-9/10 h-9/10` con `bg-sunken`, bloque de info (título compuesto serif + itálica, rating badge, dirección, badges de estado en mono), y precio + botón secundario a la derecha/abajo.
Jerarquía visual por grupo de resultados:
1. Grupo destacado (`--accent-live`, punto pulsante) = coincidencia total
2. Grupo secundario (`--primary`) = próximos en horario
3. Grupo neutro (`--text-muted`) = alternativas

### 6.8 Badges / pills de estado
`font-mono-tech`, `text-[8px]` a `text-[10.5px]`, `uppercase`, tracking amplio, `px-2 py-0.5`, `rounded-sm`, fondo `bg-sunken` o color sólido de estado (`--accent-live` para "disponible ahora").

### 6.9 Toggle de tema
Switch tipo pastilla, pero **cuadrado**, no circular: track `w-10 sm:w-13 h-5 bg-sunken-inner rounded-sm`, knob `w-4 h-4 bg-primary rounded-sm` que se desplaza con `transform: translateX(28px)` en modo claro. Transición `.3s cubic-bezier(0.34,1.56,0.64,1)` (único componente del sistema con efecto de rebote, reservado para este control de encendido/apagado).

### 6.10 Toast de confirmación
Posición fija `bottom-6 right-6`. Entra/sale con `translate-y-24 opacity-0` ↔ visible, `transition-all .3s cubic-bezier(0.16,1,0.3,1)`, permanece 3.6s antes de ocultarse.

### 6.11 Mapa decorativo (SVG)
Fondo plano + `radialGradient` de brillo central + rectángulos como manzanas urbanas (`--map-block`) + líneas gruesas como avenidas (`--map-road`) + líneas finas como calles secundarias (`--map-road-subtle`) + círculos concéntricos punteados alrededor del punto activo + un pulso animado en el punto de ubicación. Pines HTML superpuestos, posicionados en `%`.

---

## 7. Iconografía

- **Material Symbols Outlined**, variable en peso (`wght,FILL@100..700,0..1`).
- Tamaños en `text-[Npx]`, rango `11px–17px`.
- Set base: `verified`, `verified_user`, `location_on`, `star`, `check`, `north_east` (CTA principal), `arrow_forward` (links/CTAs secundarios), `restart_alt` (reset), `search`, `diamond` (VIP).

> **Nota de integración:** las pantallas de `docs/screens.md` referencian iconografías (servicios, disponibilidad, acciones). La librería oficial de iconos del sistema es **Material Symbols Outlined** (esta sección). No se usa Lucide React ni emojis en la UI.

---

## 8. Micro-interacciones

Duración y curva **unificadas** para todo hover que combine varias propiedades (fondo, sombra, transformación): `.2s cubic-bezier(0.16,1,0.3,1)`. Excepciones deliberadas y únicas:

| Elemento | Transición | Motivo de la excepción |
|---|---|---|
| Cambio de tema global (`html`, `body`) | `background-color .3s ease, color .3s ease` | Cambio de paleta completa, necesita ser más lento que un hover puntual |
| Knob del toggle de tema | `.3s cubic-bezier(0.34,1.56,0.64,1)` (rebote) | Único control tipo interruptor físico del sistema |
| Imagen destacada (retrato) | `grayscale contrast-125` → `hover:grayscale-0 hover:scale-105`, `.7s` | Efecto editorial deliberadamente lento, no es feedback de UI |
| Toast | `.3s` traslado + opacidad | Entrada/salida de notificación, no hover |

Todo lo demás (tarjetas, chips, botones, badges) usa la transición unificada de `.2s cubic-bezier(0.16,1,0.3,1)`.

**Cursor:** todo elemento interactivo (botón, chip, pin de mapa, toggle) lleva `cursor-pointer` explícito en su clase, sin depender del comportamiento por defecto del navegador.

**Foco de teclado:** todo control interactivo define `outline: none` pero debe ir acompañado siempre de un estado `:focus-visible` equivalente al hover (mismo `background-color: var(--bg-hover-surface)` o `box-shadow` con `--primary` al 30% de opacidad) — el sistema no depende del outline nativo del navegador, pero sí debe dar una señal visual de foco por teclado en todo componente.

---

## 9. Escala de z-index

Capas fijas para evitar colisiones entre elementos flotantes (en el código original, header y toast comparten `z-50` sin necesidad):

| Capa | z-index | Uso |
|---|---|---|
| Contenido base | `z-0` – `z-10` | Pines de mapa, elementos posicionados dentro de una sección |
| Header fijo | `z-40` | Barra superior con blur |
| Dropdowns / menús | `z-50` | Buscador expandido, selectores |
| Toast / notificaciones | `z-[60]` | Siempre por encima de header y dropdowns |
| Modales / overlays | `z-[70]` | Reservado para diálogos a pantalla completa |

## 10. Estados de control: disabled

Todo botón o input puede recibir un estado deshabilitado, con tratamiento uniforme en ambos temas:

```css
[disabled], .is-disabled {
  opacity: 0.45;
  cursor: not-allowed;
  pointer-events: none;
}
```

No se aplica `grayscale` ni cambio de color de fondo — solo opacidad reducida y cursor `not-allowed`, para mantener el mismo lenguaje tonal del componente en su estado inactivo.

## 11. Scrollbar

```css
::-webkit-scrollbar { width: 4px; height: 4px; }
::-webkit-scrollbar-thumb { background: rgba(198,146,70,0.3); border-radius: 2px; }
::-webkit-scrollbar-track { background: var(--bg-main); }
```
Scrollbar minimalista, coloreada en `--primary` al 30% de opacidad, siempre ultra-fina (4px), con el único radio permitido fuera de `rounded-sm`/`rounded-none` estándar (2px, por ser un detalle microscópico del thumb).

---

## 12. Stack técnico y convenciones

> **Adaptación al proyecto (Next.js / App Router):** la spec de Stitch se escribió sobre Tailwind CDN (prototipo). En Groasis, la **identidad** de Stitch (tokens, componentes, animación, reglas) se preserva intacta; se implementa con el stack del proyecto (Next.js + Tailwind + TypeScript) materializando los tokens como variables CSS en `globals.css` y los componentes en `src/components/`. Los valores visuales son los de esta guía, sin excepción.

- **Tailwind**: `darkMode: "class"` (`.light` / `.dark` en el raíz).
- `tailwind.config` mapea los tokens CSS a nombres Tailwind (`background`, `surface`, `primary`, `secondary` → `accent-live`, `on-surface`, `outline`) y añade `spacing.max-width: 88rem`.
- Todo color en componentes se referencia como `var(--token)` dentro de clases arbitrarias (`bg-[var(--bg-sunken)]`), nunca clases Tailwind de color estándar — es lo que permite el theming dinámico.
- `font-mono-tech` reservado exclusivamente para datos/UI de sistema; nunca para contenido editorial.
- Cada tema (`:root` y `html.light`) se define en **un único bloque** de variables; no debe coexistir más de una fuente de verdad por modo.

---

## 13. Checklist de reglas de oro

1. Sin bordes, nunca. Profundidad = sombra + cambio de superficie.
2. Esquinas rectas siempre: `rounded-sm` máximo, `rounded-none` en indicadores/badges/checkboxes. Cero `rounded-full` en todo el sistema, incluido el toggle de tema.
3. Todo color pasa por variable CSS — cero hex hardcodeado en componentes, un único bloque de definición por tema.
4. Titulares combinan Syne (peso fuerte, tracking negativo) + Newsreader itálica dorada para la palabra clave.
5. Toda métrica/dato/hora/precio va en Space Mono, mayúsculas, tracking amplio.
6. El accent "live" cambia de matiz entre modo claro/oscuro (menta ↔ azul); el resto de tokens mantiene la misma identidad tonal en ambos modos.
7. Hover en tarjetas = elevación (`translateY(-2px)`) + sombra más profunda, misma duración/curva que el resto de propiedades del hover (`.2s cubic-bezier(0.16,1,0.3,1)`). Nunca cambia borde ni radio.
8. Botones primarios: `rounded-none`, mono uppercase, layout `justify-between` con precio a la derecha, `cursor-pointer` explícito.
9. Estados (disponible / coincidencia / alternativa) se codifican por color de punto + texto, agrupados en secciones jerárquicas explícitas.
10. Las secciones no llevan caja: solo el contenido atómico (tarjeta, fila, slot) recibe `surface-card`/`surface-sunken-box`.
11. La proporción entre niveles de sombra (`surface` / `sunken` / `dropdown`) es la misma en claro y en oscuro — solo cambian color e intensidad absoluta.
12. Todo control interactivo lleva `cursor-pointer` explícito y un estado `:focus-visible` equivalente a su hover.
13. Los elementos flotantes respetan la escala de z-index (§9): header, dropdowns, toast y modales nunca comparten capa.
14. Los controles deshabilitados solo bajan opacidad y cambian el cursor a `not-allowed` — nunca cambian de color ni pierden la forma del componente.