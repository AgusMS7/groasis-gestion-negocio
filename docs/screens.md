# Screen Spec de Groasis — Pantallas y Flujos de Usuario

Este documento define **qué pantallas existen, qué muestran y cómo se componen** (estructura, bloques, componentes que participan, estados y flujos). Es la referencia que el frontend consume para ensamblar la UI.

> **Nota de alcance:** este documento describe **la estructura de las pantallas**. La nomenclatura hace referencia a "barberías"; si el producto se redefine como multi-vertical (agenda de servicios en general), este archivo se actualiza solo en terminología, no en estructura.

> **Alcance UX-only:** este documento define composición, orden, flujos y reglas de negocio
> visual. No define colores, tipografías, iconos ni componentes concretos: eso vive en
> `design.md` (identidad Salvia/Ámbar) y se aplica vía la Skill `groasis-design`.
> Si una descripción visual de este archivo contradice `design.md`, manda `design.md`.

---

## Mapa de pantallas

| # | Pantalla | Ruta sugerida | Rol de acceso | Estado |
|---|----------|---------------|---------------|--------|
| 1 | Pantalla principal del cliente (exploración + reserva) | `/` | Público (reserva por sitio exige cuenta; WhatsApp sin cuenta) | Redefinida 2026-09-05 en este doc |
| 2 | Popup de reserva | overlay sobre `/` | Público (Confirmar exige cuenta; WhatsApp sin cuenta) | Redefinido 2026-09-05 en este doc |
| 3 | Dashboard del negocio (Fase 1) | `/{tenant}/dashboard` | Autenticado + tenant | Planificada (Fase 1) |
| 4 | CRUD de servicios/horarios (Fase 1) | `/{tenant}/settings` | Autenticado + tenant | Planificada (Fase 1) |
| 5 | Agenda visual semana/día (Fase 1) | `/{tenant}/agenda` | Autenticado + tenant | Planificada (Fase 1) |

> Las pantallas 3-5 pertenecen a Fase 1 (CRUD de dominio + agenda) y se especificarán con sus **contratos de datos** cuando se defina el scaffold de modelos/RLS/queries. Este documento mantiene la única pantalla pública del cliente (1 y su popup 2) detallada.

> **Supersesión (2026-09-05):** el layout anterior de 4 bloques (Filtros / Mapa / Mejor opción / Resultados) con sliders dobles y semáforo verde/amarillo/gris queda **reemplazado** por la estructura Hero + Header + Explorer + B2B/Footer definida abajo. Ver `decisions.md` (entrada 2026-09-05).

---

## Principios de diseño (aplican a todas las pantallas)

Estos principios guían el diseño de todas las pantallas:

1. **Comunicación visual antes que texto** — iconos y marcas geométricas transmiten estado; el texto solo si es estrictamente necesario.
2. **Sin fricción** — encontrar y reservar con la menor cantidad de clicks posible.
3. **Nunca descartar, solo degradar** — los filtros informan y ordenan, nunca bloquean la reserva. Toda card es accionable.
4. **Responsive sin scroll horizontal** — los bloques se reorganizan verticalmente en pantallas pequeñas.
5. **Exploración opcional** — reservar directo si se sabe qué se quiere, o explorar; ambos caminos coexisten.

---

## Pantalla principal del cliente

### Estructura general (2026-09-05)

```
┌─────────────────────────────────────────────────┐
│ HERO (100vh)                                    │
│ Qué / Dónde / Cuándo + [Descubrir ↓]            │
├─────────────────────────────────────────────────┤
│ HEADER (transparente → sólido al scrollear)     │
│ logo | para tu negocio | toggle tema | perfil   │
│ + barra específica colapsable                   │
├─────────────────────────────────────────────────┤
│ EXPLORER (protagonista)                         │
│ Mapa (Leaflet+OSM)  │ Cards horizontal          │
│ pins + minicards    │ Recomendada / Coincid. /  │
│                     │ Parcial / Seguir explor.  │
│                     │ + [Mostrar más]           │
├─────────────────────────────────────────────────┤
│ B2B (Groasis para tu negocio) + FOOTER          │
└─────────────────────────────────────────────────┘
```

### Bloque 0: Hero (100vh, sin ruido)

- **Wording vigente (2026-09-22):** H1 «Encontrá tu lugar. Tu estilo.» — la frase
  «Tu estilo.» lleva un resaltado (forma a definir en diseño, no especificada acá).
  Subtítulo: «Contanos qué, dónde y cuándo. Te presentamos tus mejores opciones.»
- Solo respuesta a Qué/Dónde/Cuándo. Sin login, sin registro.
- **Qué:** multi-select de servicios (más usados primero + ver todos). Vacío = sin filtro.
- **Dónde:** texto libre + "usar mi ubicación" (Geolocation API). Autocomplete Google diferido (costo) — ver decisiones.
- **Cuándo:** desplegable con dos ButtonGroups — `Día` (Hoy / Mañana / Esta semana) y `Horario` (Mañana / Tarde / Noche). Una opción por grupo; tocar de nuevo la opción la quita (toggle). La selección se acumula en chips (reloj/calendario) dentro del campo y setea el rango específico (única fuente de verdad).
- CTA: `Descubrir ↓` (invita a explorar sin filtros, no promete reserva).
- Animación hero→explorer: fade + slide, header de transparente a sólido (sin salto de layout).

### Bloque Header + filtros específicos

**Header:** isotipo/logo | `Groasis para tu negocio` (ancla a B2B) | toggle tema pequeño arriba a la derecha (fuera del dropdown) | perfil:
- No autenticado: `Entrar / Crear cuenta`.
- Autenticado: `Mis reservas / Mi cuenta / Dashboard (solo admin) / Cerrar sesión`. `Cambiar contraseña` y `eliminar cuenta` viven dentro de Mi cuenta, no en el menú.

**Barra específica (colapsable bajo el header, sticky):**
Orden: `Buscar local (destacada, con sugerencias: favoritas, últimas, cercanas) > Servicios > Cuándo > Distancia > Precio`.
- **Buscar:** solo local específico (nombre). Con sugerencias.
- **Servicios:** mismo estado que el Qué del hero.
- **Cuándo (EN PRUEBA):** `calendario-rango + timeline-rango + presets`. Día `Desde → Hasta` (Hoy/Mañana/fecha/Sin límite), hora `Desde → Hasta` (time nativo + franjas). Resumen `Jue–Sáb · 14–19h` + conteo en vivo. Fallback si no convence: Desde/Hasta nativos.
- **Distancia:** single `Hasta X km` (mínimo siempre 0).
- **Precio:** single `Hasta $X` sobre la **suma de los servicios elegidos** (el máximo es lo que importa).
- Colapsada muestra pills resumen (`Corte · Mañana · <5km ✕`) + lupita siempre visible.
- Filtros del hero setean estos; si se entra con Descubrir, todo en default (todos, sin fecha, sin distancia, sin tope, búsqueda vacía).

---

### Bloque Explorer: mapa + cards

**Mapa (diferenciador, protagonista):**
- Stack gratuito: Leaflet + OSM. Google solo para rating en card (con atribución). Sin rating sobre pins.
- Pins chicos. Hover/click abre minicard. `Mostrar más` carga siguiente página de cards y pinta sus pins (nunca toda la ciudad de golpe).
- Sincronía: hover card → highlight pin; hover pin → highlight card.

**Cards (horizontal + Mostrar más):**
- Separadas en 4 secciones con divisorio sutil (el texto aparece 4 veces, no por card):
  1. `Recomendada` (una sola, la primera de Coincidencias —o Parciales si no hay— según Priorizar; visualmente mayor).
  2. `Coincidencias` (encajan en todo).
  3. `Coincidencia parcial` (falta algo).
  4. `Seguir explorando` (alternativas para otro servicio/momento; nunca "No disponible", sin negatividad).
- **Bloques fijos por disponibilidad, orden dentro del bloque** por `Priorizar por: Favoritos / Rating / Precio / Distancia` (default `Favoritos > Rating alto > Precio bajo > Distancia corta`) + toggle `Solo favoritas`. Ordenar no mezcla bloques: una parcial barata nunca salta sobre una completa.
- Toda card es accionable (el filtro nunca bloquea). La no ajustada muestra horario real para invitar a cambiar de opinión.

**Indicador de encaje (único, mapa ≡ card):**
- Principio UX (intocable): el nivel de encaje se comunica con un indicador en posición fija
  (esquina superior izquierda de la card, idéntico al pin del mapa), y la sección Recomendada
  recibe un tratamiento destacado + badge. El encaje **nunca se comunica solo con color**
  (accesibilidad): siempre hay forma y/o etiqueta además del color.
- Forma concreta (visual, obsoleta la anterior `●/◐/○` + halo): la define `design.md`
  (pin salvia normal, pin ámbar recomendado, pill de disponibilidad, badge "Top Pick")
  y la aplica la Skill `groasis-design`. No se describe acá para no duplicar.
- Un solo componente en ambos lados (mapa y card). Hover sincronizado card↔pin.

---

## Minicard vs Card (armonía)

Regla: **Minicard = identificar + gancho. Card = decidir.** Mismos datos, distinta profundidad.

### Minicard (un solo botón, sin botones internos, sin rating)

- Nombre
- `distancia · próximo turno` (ej: `1,2 km · Hoy 18:30`)
- Solo servicios filtrados (el faltante apagado, sin ✗)
- ♥ solo display (se marca desde la card; botón-dentro-de-botón inválido)
- Click en cualquier parte → abre el popup directo (camino rápido del mapa).

### Card (decisión completa, misma base + indicador)

```
┌─────────────────────────────────────────────────────┐
│ [indicador] Nombre de la barbería          ♥        │
│             Abierto · Lu–Sá 9–18 · 1,2 km           │
│             ★ 4.8 (124) [Top Pick]                  │
│                                                     │
│  Servicios del local (destacados los filtrados)     │
│  Próximo turno + $ total de TUS elegidos            │
│                                                     │
│  [   Reservar   ]  (sublabel: con cuenta)           │
│  [  WhatsApp (ancho completo, sin cuenta)  ]        │
│  *WhatsApp transmite "más fácil"; layout a validar  │
│  en diseño. Interino: toast "en desarrollo".        │
└─────────────────────────────────────────────────────┘
```

- La forma visual del `[indicador]`, el badge `Top Pick`, colores y tipografías los define
  `design.md` (no este archivo). La sección se sigue llamando "Recomendada".

- Servicios totales del local, destacados los filtrados; faltante apagado.
- `Abierto + horarios reales` siempre visibles (sostiene "no descartar").
- Acciones: `Reservar` (con cuenta, sublabel pequeño fuera/abajo del botón) + `WhatsApp` ancho completo secundario. Interino: WhatsApp muestra aviso "en desarrollo".
- Toda card abre el mismo popup.

---

## Popup de reserva

### Entrada

Recibe tenant + servicios pre-seleccionados + rango Día/Hora + profesional (si había). No hace elegir de nuevo.

### Orden de secciones

```
1. Servicios (editables, solo bookable, precio+duración, toggle recalcula total)
2. Cuándo (slot CONCRETO, no rango: día [próximos 7 + calendario] + hora [grilla real];
   si no hay hueco: "lo más cercano: Vie 12:30", nunca vacío seco)
3. Quién te atiende (colapsado por defecto: Cualquier disponible / Juan / Pedro — solo nombre, sin rating)
4. RESUMEN vivo sticky (barbería · servicios · día hora · profesional · $ total · duración)
5. Acciones:
   [Confirmar reserva] (con cuenta; microcopy "Para reservar por acá necesitás cuenta")
   [WhatsApp] (sin cuenta; futuro: wa.me al Tenant.phone con mensaje pre-armado con contexto)
```

### Comportamiento

- Filtro informa, nunca bloquea: si filtró hasta $5.000 y sale $6.000, se muestra y deja seguir; el popup se pre-configura con lo más cercano a filtros, editable.
- Sin sesión al confirmar: **mismo modal cambia a estado auth** (`Creá tu cuenta para seguir [Entrar/Crear cuenta] [volver]`), conserva todo. Sin modal-sobre-modal.
- WhatsApp: por ahora toast "en desarrollo". Futuro: deep-link con contexto (tenant + elegidos + rango) para que el bot continúe, no reinicie; el bot pide mínimos (nombre/apellido/edad) en chat, sin formulario previo. Copy de "asistente que confirma tu turno", no "IA inteligente". Transparencia: aclarar que es automático.
- Cierre: X + fuera + Esc, con confirmación solo si ya eligió slot. Foco atrapado (a11y).
- Mobile: bottom-sheet full-screen, resumen + botones sticky.

---

## Selector de rango de día/hora (detalle)

Ver "Cuándo (EN PRUEBA)" arriba. Reglas: pasado deshabilitado, `Desde → Hasta` con `Sin límite` como default superior, conteo en vivo, mobile un mes + bottom-sheet.

---

## Responsive design

| Tamaño | Comportamiento |
|---|---|
| Desktop ≥1024px | Mapa sticky ~50% + cards horizontal con scroll-snap + flechas |
| Tablet 768-1023px | Mapa arriba, cards abajo |
| Móvil <768px | Mapa sticky top (~40vh) + cards carousel (peek 1.2) + popup bottom-sheet (detalle a cargo de Frontend) |

1. Sin scroll horizontal. 2. Mapa nunca único camino (a11y: la lista es 100% usable sin mapa). 3. Sliders/timeline táctiles.

---

## Estados (todas las zonas)

- Loading: skeletons de cards/minicards/pins (no spinners sueltos).
- Vacío: nunca seco; si no hay completas se muestran parciales + `Seguir explorando` + sugerencia de ampliar rango.
- Slot ocupado a mitad del popup: marca ocupado + propone siguiente automáticamente.
- Sin permiso de ubicación: Dónde/distancia funcionan con texto libre.
- WhatsApp interino: toast "en desarrollo".

## Accesibilidad (no negociable)

- Calendario/timeline con teclado (flechas + Enter), `prefers-reduced-motion` apaga animación/movimiento, contraste sin depender solo de color (forma + etiqueta además del color).
- Minicard es un botón único (sin botón anidado); ♥ en minicard solo display.
- Popup con foco atrapado, Esc, labels y `aria-live` en resumen/conteo.

## Alternativas descartadas (para no reabrir sin motivo)

- 4 bloques + sliders dobles + semáforo (fricción, a11y, sobrecarga).
- "Mejor opción para vos" (opaco) → `Recomendada` con criterio.
- 4 botones de ordenar que solo cambian la Recomendada → `Priorizar por` dentro del bloque.
- Card gris apagada → degradar, no descartar.
- Formulario previo a WhatsApp → pide el bot en chat.
- Modal-sobre-modal de registro → estado inline + persistencia.
- "Por acá" como label → `Reservar · con cuenta` / `WhatsApp`.
- Wording hero anterior «Encontrá tu barbería» / «Contanos qué necesitás y cuándo: te mostramos los locales que pueden atenderte.» (encasillaba el rubro; reemplazado 2026-09-22).
- Rating en pins → solo en card.
- Google Maps full / Places → costo; se usa Leaflet+OSM + geolocalización.

## Pendientes abiertos (no bloquean maquetar)

1. Wording final de acciones (validar en diseño el layout Reservar-sublabel + WhatsApp ancho completo).
2. Búsqueda con sugerencias (favoritas/últimas/cercanas) — a detallar.
3. ~~Login modal vs página~~ → **Decidido (2026-09-21): modal** con steppers del showcase (`showcase-port/pages/navigation/stepper.html`), dentro del popup (mantiene la regla sin modal-sobre-modal — ver "Auth wall" en decisiones).
4. Cuándo visual: resolver con componentes del showcase (`showcase-port`, date-pickers) + Skill `groasis-design`.
5. Mobile fino (a cargo de Frontend).
6. Bot WhatsApp + identidad sin cuenta (con Architect).
7. Modo oscuro: `design.md` solo define tema claro; el toggle existe en el header pero el tema oscuro queda pendiente de tokens.

---

## Flujo del usuario

```
1. Hero: Qué/Dónde/Cuándo (opcional) → Descubrir
2. Explorer: mapa + secciones, Priorizar, Mostrar más
3. Card/Minicard → Reservar (popup) o WhatsApp (directo con contexto / "en desarrollo" interino)
4. Popup: ajusta servicios/slot/profesional → Confirmar (cuenta) o WhatsApp (sin cuenta)
5. Sin sesión → auth inline sin perder nada (URL + localStorage) → vuelve al popup intacto
```

---

## Decisiones de diseño confirmadas (2026-09-05)

| Decisión | Opción elegida | Alternativas descartadas |
|---|---|---|
| Estructura | Hero + Header + Explorer + B2B/Footer | 4 bloques viejos |
| Mapa | Leaflet+OSM protagonista; Google solo rating | Google Maps full (costo) |
| Día/hora específico | Calendario-rango + timeline (en prueba) | Sliders dobles |
| Diferenciador | Indicador de encaje + Recomendada destacada + secciones (principio; forma concreta en `design.md`) | Semáforo verde/amarillo/gris, badges por card |
| Secciones | Recomendada / Coincidencias / Parcial / Seguir explorando | "No disponible", indicador solo inline |
| Orden | Priorizar dentro del bloque (default Fav>Rating>Precio>Distancia) | Sort global que mezcla bloques |
| Cards | Misma base, minicard botón sin acciones | Minicard con botones |
| Reserva | Dos caminos: sitio (con cuenta) / WhatsApp (sin cuenta) | Cuenta para todo / sin cuenta para todo |
| Auth wall | Estado inline del popup + persistencia URL/localStorage | Modal-sobre-modal, redirect con pérdida |
| WhatsApp interino | Toast "en desarrollo" | Formulario previo en web |
