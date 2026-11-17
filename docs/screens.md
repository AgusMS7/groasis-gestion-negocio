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
│ Box: Qué / Dónde / Cuándo / [Descubrir ↓]       │
│ (CTA = 4° segmento del box, ver Bloque 0)       │
├─────────────────────────────────────────────────┤
│ HEADER (transparente → sólido al scrollear)     │
│ logo | para tu negocio | toggle tema | perfil   │
│ + barra específica colapsable                   │
├─────────────────────────────────────────────────┤
│ EXPLORER (protagonista)                         │
│ Mapa (Leaflet+OSM)  │ Cards (lista vertical)    │
│ pins + minicards    │ barra: N locales +       │
│ sticky · el resto   │ [Priorizar por]          │
│                     │ Coincid. total/parcial/   │
│                     │ Seguir explor. + [Mostrar │
│                     │ más]                      │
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
- **Box Qué | Dónde | Cuándo | CTA (composición, 2026-09-23):** los tres campos y el CTA
  viven en la misma fila (box de altura fija, una línea, ancho máximo del contenido). El
  CTA `Descubrir ↓` es el **4° segmento del box** (no una fila debajo, como decía la
  versión anterior), con flecha en V. Invita a explorar sin filtros, no promete reserva.
- Animación hero→explorer: fade + slide **diferida a M6** (decisión 2026-09-22, ver
  `decisions.md`); header de transparente a sólido (sin salto de layout). En M1 el CTA es
  funcional (ancla a `#explorer`) sin animación. Reposo asistido (decisión usuario):
  la hero es binaria (se ve entera o no): 25% superior sube siempre, 50% del medio
  manda la dirección medida contra el último reposo (subiendo termina de subir,
  bajando termina de bajar; ante micro-deriva, al más cercano), 25% inferior baja
  siempre; animación propia (hasta 600ms, curva easeInOut del sistema, proporcional
  y abortable ante input). El destino queda pegado bajo el header fijo (64px, sin
  resto de hero en el medio). Lado explorer y `prefers-reduced-motion`: reposo libre.

### Bloque Header + filtros específicos

**Header:** isotipo/logo | `Groasis para tu negocio` (ancla a B2B) | toggle tema pequeño arriba a la derecha (fuera del dropdown) | perfil:
- No autenticado: `Entrar / Crear cuenta`.
- Autenticado: `Mis reservas / Mi cuenta / Dashboard (solo admin) / Cerrar sesión`. `Cambiar contraseña` y `eliminar cuenta` viven dentro de Mi cuenta, no en el menú.

**Barra específica (pestaña + desplegable de una sola pieza, overlay sin push por
ahora):** la barra rápida y su desplegable **son una sola forma** —pestaña blanca
apoyada en el borde de la banda que se despliega en el panel— dibujada como una
silueta única, no como dos cajas pegadas (asset propio, no existe en el port; ver
`decisions.md`). Cerrada: la pestaña apoya contra el borde de la banda con radio
chico arriba y **costados rectos de punta a punta**. Abierta: sus costados siguen
rectos y sólo su mitad de abajo **se abre en curva** hasta el borde del panel,
quedando una sola superficie blanca sin línea ni costura en la unión. Sin línea de
resumen: las pills son el resumen.
Los filtros completos crecen debajo con revelado (referencia de conducta:
acordeón 708 del port). El fondo de la pestaña **no** despliega: sólo el botón sort lo hace
(decisión del usuario 2026-10-05; antes el fondo abría y además era un `div` clickeable sin rol
ni teclado). Sin lupita.
Registro (cerrado 2026-10-07, Ronda 10; recomposición 2/2/2 en Ronda 11): tres facetas
en columnas —1 columna en móvil, 2 desde 768px y 3 desde 1280px, con hairline entre
ellas—, **dos secciones cada una**, sin pies de faceta:
- **`Mi ubicación` + `Buscar local`** (columna 1): `Mi ubicación` = texto libre + botón
  GPS + distancia (presets rápidos `≤2 / ≤10 / ≤25 / ≤50 km` + piso `Desde X km` /
  tope `Hasta X km` + slider). La distancia vive acá porque **necesita centro**: el renglón de
  rango está **desactivado hasta que haya una ubicación** (por texto o por GPS, que también
  pone `2 km` de radio si el usuario no eligió piso ni tope); los presets quedan vivos.
  `Buscar local` = sugerencias por nombre. Al buscar, la card del local queda a la
  vista con un velo que la destaca ~1,2s y **se destaca una sola vez por
  búsqueda**: después el uso es normal (el filtro se puede tocar y la lista se
  puede scrollear; el velo no vuelve).
- **`Día` + `Hora`** (columna 2): `Día` = presets `Hoy / Mañana / Esta semana / Este mes`
  + campos de dos cifras `Desde · Hasta` + **cinta de días** + calendario flotante,
  tope de 60 días. El de fin espeja el de inicio. `Hora` = presets `Mañana / Tarde / Noche`
  + campos hora, slider 0–23h. El extremo de las tres barras es el máximo real y arrastrar
  **más allá** de ese extremo es el paso final al estado sin límite. En las tres, **siempre un
  step de diferencia entre los dos thumbs** —superpuestos no se podrían separar—, y el
  value-label de un extremo sin límite dice `∞` con la unidad de su barra (`∞ km`, `∞`, `$∞`),
  porque `∞` y el máximo ocupan el mismo punto del riel.
- **`Servicios` + `Precio`** (columna 3): `Servicios` (mismo estado y control que el Qué
  del hero, con los chips chicos **que entran por el ancho disponible** y sólo después el
  `+N`) y `Precio` (piso `Desde $X` / tope `Hasta $X` sobre la suma
  de los elegidos, máx $100.000 + rápidos `Max $10k / $50k / $100k`).

Cada sección es `punto de estado · rótulo · regla · valor · escoba` en una línea de
**36px —la misma medida que un control—**, y los controles al ancho completo abajo. El
punto va en gris con la sección vacía y en salvia cuando tiene filtro; el **valor** de la
derecha —*itálica* y en un tono apagado— dice *qué* se está filtrando. Ese texto **no es
propio del panel**: sale de la misma fuente que los chips de filtros activos
(`filter-summaries`), así que rótulo y chip no pueden diferir. El precio **siempre** lleva
`$` y la distancia **siempre** su operador (`≥` en el piso, `≤` en el tope):
`Palermo ≤ 25 km`, `08 oct – 20 oct`, `09:00 – 18:00`, `Hasta $10.000`, `Corte +2`.
Y la regla es el aire que queda entre ambos: llega
**hasta el borde de la sección** cuando no hay filtro y se acorta sola, con su margen, cuando
el valor y la escoba aparecen. La escoba no aparece sin valor (y no deja hueco). Las dos
secciones de una misma columna arrancan en la misma línea base **y terminan en la misma altura**:
las tres columnas cierran a la misma `y` y el aire de las secciones cortas queda **abajo**.
La escoba limpia la sección entera. **Todos los controles del panel miden lo mismo**
(36px de alto, 8px de radio, borde `neutral-400` —con los tres estados del `TextField`
(base / hover / seleccionado) en el spinbox y la cinta—; los extremos de rango tienen ancho fijo
de 100px, o 116px en precio y día, que son los que no entran en 100). Los controles
**muestran** el valor, no lo describen; el nombre del extremo de un rango va en **tooltip**,
no en placeholder. Los extremos tienen **estado base en vez de hueco**: el de inicio
arranca en `0` (= sin piso) y el de fin en `∞` (= sin techo, un estado, no un valor) —
sin negatividad y el primer `+` da siempre el primer step. **Bajar desde el estado sin
límite da el tope**, no el piso (`∞ --−--> 50 km`), y el `∞` se recupera con un `+` más
allá del tope, que es el último valor real: el extremo derecho de la barra **es** 50 km.
Dentro del spinbox el reparto es `prefijo · valor · unidad` con el **valor centrado en
horizontal y vertical**, la unidad a su derecha con el texto pegado al número y el `∞` en
el lugar del valor: `[12 km | ⌃⌄]`, `[$ 10.000 | ⌃⌄]`, `[09:00 hs | ⌃⌄]`,
`[∞ oct | ⌃⌄]`. Lo tipeado manda —cruzando el otro extremo lo ajusta— y lo inválido
no se aplica. **Dos familias de pasos**: el spinbox es fino (1 km · 1 día · 15 min ·
$500) y la barra del medio es gruesa (1 km · 1 h · $1000); la barra acepta posiciones
entre pasos y sólo redondea lo que se arrastra. Mantener apretado una flecha repite
el paso acelerando **el ritmo**, no el valor; con teclado no hay repetición.
**Día no tiene slider**: la cinta del medio es un control (un rectángulo redondeado que
scrollea, con el rango como banda continua y el inicio del rango a una celda del borde
izquierdo, con el difuminado empezando ahí) y es la que **alterna** el calendario con un
click —no se arrastra—; el scrolleo es el nativo (rueda y dedo). Al cambiar el rango la cinta **se desliza** con una curva
que se pasa un poco del destino y vuelve (una rueda buscando el valor).
**El día rompe la regla de los otros tres** en sus tres extremos: el de **inicio** tiene
`∞` por estado base (su primer `+` da hoy, y bajar desde hoy vuelve a `∞`), y el de **fin es
espejo del de inicio** —muestra lo mismo mientras no se toque, su `−` está apagada siempre
y no se puede tocar antes que el de inicio—, así que el filtro es un día puntual hasta que
se lo extiende. El espejo es de pantalla: `hasta` sigue valiendo "el mismo día que
`desde"`, así que la URL no cambia.
Las columnas se separan **sólo con aire** (32px), sin hairline vertical.
El calendario **no agranda el panel**: es un popover flotante anclado a la cinta
(portal al `body`, plano con borde como el desplegable del campo, cierre por click
afuera —que cierra **sólo el calendario**, no el panel— o `Esc`): 1 mes en móvil, 2
desde 768px, y **desliza al cambiar de mes** (la grilla entra y sale, la etiqueta se
desvanece).
Footer sticky al pie del panel, a la derecha y en ese orden: `Limpiar todo` (texto
apagado) + `Mostrar N locales` (conteo calculado sobre lo que el panel va a aplicar;
única acción con texto blanco). El aire de arriba y de abajo es el mismo (16px).
`Limpiar todo` limpia **borrador y aplicado** de una vez, así que se habilita con
cualquiera de los dos: *hay algo que limpiar*, que no es lo mismo que *hay algo que
aplicar* (con filtros aplicados y el borrador sin tocar no hay nada que aplicar, pero sí
todo que borrar). El CTA de aplicar, en cambio, depende sólo de lo segundo.
**Borrador → aplicar:** el panel no escribe la URL mientras se edita; el CTA la escribe (un
solo replace). Las pills de la pestaña reflejan lo aplicado.
- Colapsada, solo se ve la pestaña con pills resumen (`Corte · Mañana · <5km` + tacho).
  Distancia y precio llevan **un** pill por rango (piso, tope o ambos) y su tacho limpia el
  rango completo.
- **Los chips de filtros activos salen de una sola lista** (`useFiltrosActivos`), y el texto de
  cada uno es **el mismo que muestra la línea de rótulo de su sección**: `Palermo ≤ 25 km`,
  `08 oct – 20 oct`, `09:00 – 18:00`, `Hasta $10.000`. **Servicios es la única excepción**: un chip
  por servicio elegido. Los chips reflejan lo **aplicado** (la URL), no el borrador del panel. La
  hero usa esa misma lista —mismo texto, mismo tacho— y sólo cambia el dibujo (su chip vive dentro
  del campo).
- La pestaña mide **exactamente el ancho de la columna del middle** (a 1280 o más), y la fila de
  pills es un scrolleo horizontal: el borde que todavía tiene chips va **difuminado** (más a la
  derecha, o a los dos lados en el medio) y se puede **arrastrar con el mouse**. Con 4px de
  umbral: por debajo es click —borrar el chip— y por encima es arrastre, cuyo click no borra
  nada.
- Filtros del hero setean estos; si se entra con Descubrir, todo en default (todos, sin fecha, sin distancia, sin tope, búsqueda vacía).

---

### Bloque Explorer: mapa + cards

**Composición de la zona (decisión del usuario, 2026-10-21; reparto revisado el
2026-11-13):** en desktop la zona es de **dos columnas: el mapa a la IZQUIERDA
y la lista de cards a la derecha**. El mapa es **sticky** (alto de la ventana
menos el header fijo) y la lista scrollea a su lado: el scroll es el de la
página, no un scroll interno.

El reparto (2026-11-13): **el mapa se lleva el resto del ancho y la columna de
las cards lo que necesitan** — 688px = las 640 de la card + 24 de aire por
lado. Así **no queda hueco muerto** entre el mapa y las cards (el pin↔card de
M4 se leen de un vistazo) y el sobrante de la pantalla es mapa, que es lo que
un mapa de contexto quiere. El mapa tiene un **piso de 420px**: por debajo, la
columna de las cards se encoge (y con ella, el corte de chips). El bloque de
contenido va **al centro** de su columna (24 de aire a cada lado).

*Por qué el mapa a la izquierda y no a la derecha:* es el orden que ya
definía este documento y **mantiene la coherencia con mobile**, donde el mapa
va ARRIBA y las cards abajo — en los dos tamaños el mapa es lo primero. La
sincronía card↔pin también se lee mejor con el pin a la izquierda de la card.
*(Lo mayoritario en la industria es al revés —Airbnb, Yelp y Booking listan a
la izquierda y el mapa a la derecha— pero el mapa va pegado a la columna de
las cards por el mismo motivo: el pin y su card se leen juntos.)*

**La lista de cards es VERTICAL en todos los tamaños.** La card es horizontal
(foto a la izquierda, contenido a la derecha); lo que es vertical es la lista.
Se descarta el carrusel horizontal de cards que figuraba antes en la tabla de
responsive: una card horizontal no entra en un carrusel angosto y la lista
vertical deja ver más locales por pantalla.

**Mapa (diferenciador, protagonista):**
- Stack gratuito: Leaflet + OSM. Google solo para rating en card (con atribución). Sin rating sobre pins.
- Pins chicos. Hover/click abre minicard. `Mostrar más` carga siguiente página de cards y pinta sus pins (nunca toda la ciudad de golpe).
- Sincronía: hover card → highlight pin; hover pin → highlight card.

**Cards (lista vertical + Mostrar más):**
- Separadas en 4 secciones con divisorio sutil (el texto aparece 4 veces, no por card):
  1. `Recomendada` (una sola, la primera de Coincidencias —o Parciales si no hay— según Priorizar; visualmente mayor).
  2. `Coincidencias` (encajan en todo).
  3. `Coincidencia parcial` (falta algo).
  4. `Seguir explorando` (alternativas para otro servicio/momento; nunca "No disponible", sin negatividad).
- **El divisor de sección** (2026-11-13): el rótulo con su número y, **a la
  derecha, la línea que arranca justo después del texto** y corre hasta el
  borde de la columna (antes iba debajo, de ancho completo). Es decorativa: el
  nombre real de la sección lo dan el `<h3>` y el `aria-label` de la sección.
- **La barra de resultados** (2026-11-13; **2026-11-14, sin hairline**):
  arriba de la lista. El **total a la izquierda** (`9 locales`) y el control
  de orden **a la derecha** (`Priorizar por:` + el menú) — el patrón de las
  listas de resultados: el orden va arriba a la derecha, y el rótulo visible
  alineado con el contenido que afecta (VA.gov Design System, Sort). **Sin
  hairline abajo**: la regla la pone el divisor de sección, que está a 32px
  (el gap de la lista) — dos reglas del mismo alfa a esa distancia eran ruido.
  La barra se separa de la primera sección con el aire de la lista.
- **Bloques fijos por disponibilidad, orden dentro del bloque** por el control
  `Priorizar por:` (2026-10-23; **2026-11-14, menú de elección única**,
  `decisions.md`): es un **menú de elección única** (asset 705 del port,
  `ui/Menu.tsx`): el trigger muestra el valor vigente y la lista marca el
  elegido. Las filas son las del **select** del port (315) con la medida del
  botón (13px/20px, padding 4px 8px: al abrir, el texto no cambia de tamaño
  y las filas tienen su mismo alto); el papel, padding 4px y radio 10px. El
  elegido va en **salvia** (`alpha(primary, 8%)` del port, transpuesto) + peso
  500, y se oscurece con el puntero o el teclado encima. El papel **entra y
  sale creciendo desde el botón** (el Grow del port: `scale(0.75, 0.5625)` con
  el origen en la esquina del papel más cercana al botón: arriba a la
  derecha) y con movimiento reducido no hay animación. **Las etiquetas llevan el método** — `Rating (más alto)` ·
  `Precio (más bajo)` · `Distancia (más cerca)` · `Favoritos (primero)` —: el
  control ordena por una *cascada* (la clave elegida al frente, las otras
  desempatan), así que un sustantivo solo promete más de lo que hace. Ordenar
  no mezcla bloques: una parcial barata nunca salta sobre una completa. El
  recorte duro `Solo favorita` salió de la UI en la ronda del 2026-10-23 (si
  vuelve en otra fase, `drafts.md` §4).
- `Mostrar más` al pie, **centrado en el bloque de las cards**. Sólo existe
  cuando hay más: el botón apagado con "No hay más locales" ocupaba espacio y
  anunciaba algo que no es una acción (2026-11-13); el total de la barra dice
  dónde termina la lista, y un `role="status"` anuncia el **orden vigente** y
  cuántos se están mostrando (cambiar el orden reordena la lista en el sitio:
  sin el anuncio, un lector de pantalla no se entera — VA.gov `Sort`).
- Toda card es accionable (el filtro nunca bloquea). La no ajustada muestra horario real para invitar a cambiar de opinión.

**Indicador de encaje (único, mapa ≡ card):**
- Principio UX (intocable): el nivel de encaje se comunica con un indicador en posición fija
  (esquina superior izquierda de la card, idéntico al pin del mapa), y la sección Recomendada
  recibe un tratamiento destacado. El encaje **nunca se comunica solo con color**
  (accesibilidad): siempre hay forma y/o etiqueta además del color.
- Forma concreta (visual, obsoletas la anterior `●/◐/○` + halo y el badge `Top Pick`): la
  define `design.md` —el glifo del encaje más la palabra RECOMENDADA en la sección
  Recomendada— y la aplica la Skill `groasis-design`. No se describe acá para no duplicar.
- Un solo componente en ambos lados (mapa y card). Hover sincronizado card↔pin.

---

## Minicard vs Card (armonía)

Regla: **Minicard = identificar + gancho. Card = decidir.** Mismos datos, distinta profundidad.

### Minicard (un solo botón, sin botones internos, sin rating)

- Nombre
- `distancia` + la **chapa contextual** (la misma que la card: `Abierto · cierra 19:30`
  y, con rango elegido, `Turnos para vos` / `Explorar turnos`). Sin `próximo turno`:
  el `nextSlot` se retiró del contrato (decisión 2026-10-19) y el slot concreto
  aparece recién en el popup.
- Solo servicios filtrados (el faltante apagado, sin ✗)
- ♥ solo display (se marca desde la card; botón-dentro-de-botón inválido)
- Click en cualquier parte → abre el popup directo (camino rápido del mapa).

### Card (decisión completa, misma base + indicador)

Composición cerrada en el rediseño M3 (2026-10-21/22, ver `decisions.md`):

```
┌──────────┬──────────────────────────────────────────┐
│ GLIFO    │ Nombre de la barbería · Dirección        │◄ cinta
│ RECOMEN- │ Abierto · cierra 19:30                   │  favorita
│ DADA     │ [Corte] [Barba] [Cejas] [Facial]         │
│ (foto a  │                                          │
│ sangre)  │ Desde $8.500            [   Reservar   ] │
│ ★ 4.8    │                                          │
│ (124)    │                                          │
└──────────┴──────────────────────────────────────────┘
```

- **Foto a sangre:** columna izquierda (`176px`), alto completo, pega al borde
  izquierdo de la card. Sobre la foto viven los indicadores: el **glifo del
  encaje** arriba a la izquierda + la palabra **RECOMENDADA** (solo en la card
  de la sección Recomendada), el **rating** abajo (solo la barbería puntúa, vía
  `MapsInfo` — el profesional no tiene rating) y la **distancia** al lado. La
  **cinta del favorito** abraza la esquina superior derecha.
- **Renglón del título — nombre + dirección (decisión 2026-10-23):** el nombre
  primero y la dirección al lado (`·` separador, ambos ellipsis). Si la
  dirección no entra junto al nombre, **cae a renglón propio** — lo mide el
  componente en vivo, no lo decide un breakpoint (el `@media 648px` se jubiló).
  El separador baja con la dirección y se esconde si bajó (nada de un `·`
  viudo). En mobile la **distancia** acompaña a la dirección en ese renglón.
- **Chapa contextual, en renglón propio (2026-10-23, antes al lado del
  nombre):** la línea entera toma el color del estado (patrón Google Maps).
  Sin rango elegido muestra la **respuesta del horario** derivada de
  `business_hours` — `Abierto · cierra 19:30` / `Cerrado · abre mañana 09:00`
  —; con rango elegido, la **promesa**: `Turnos para vos` (cobertura total) o
  `Explorar turnos` (parcial o nula, en neutro-700). Sin punto de color: el
  separador interno es un `·` y la jerarquía interna es por peso (respuesta
  500, estado 400). El slot concreto se ve recién en el popup.
- **Chips de servicios** con la palabra reservada del encaje: lleno salvia =
  lo elegiste y lo tiene · claro sin borde = lo elegiste y no lo tiene · con
  borde = lo tiene pero no lo elegiste.
- **Precio + CTA:** `Desde $X` a la izquierda y `Reservar` outline a la derecha.
  **El CTA va `disabled` hasta M5** (decisión D-3, 2026-11-16): la reserva se
  abre en el popup (M5), así que un botón habilitado sería una acción muerta.
  Mientras está deshabilitado **no lleva barrido ámbar** y **el motivo se lee a
  la vista, junto al botón** (`La reserva se habilita cuando el local esté
  conectado`, en `caption`): el `disabled` sin explicación deja al usuario
  adivinando. El motivo es además la descripción accesible del botón
  (`aria-describedby`).
- **Acción única:** solo `Reservar` (sin `WhatsApp` en la card y sin sublabel
  `con cuenta`). Los dos caminos viven dentro del popup (M5).
- **Contraste sobre la foto (camino A, 2026-10-23):** el velo inferior ancla
  al **82%** de opacidad en el borde (scrim garantizado, técnica
  Facebook/Google) y el rating remata con **peso 600 + sombra de 1px**; la
  Recomendada lleva más velo arriba (ancla 65%) porque la palabra es texto
  plano. Sin cápsulas.
- **Espaciado (2026-10-23, "probemos"):** desktop padding 14px y gap de
  bloque 12px (chips internos 8px); mobile padding 12px y gap 10px. El alto
  de la card se mantiene (~168px desktop / 198 mobile).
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

Trial construido 2026-09-24 (era "EN PRUEBA"): calendario real + slider doble de hora + presets que escriben rangos + resumen derivado (`Hoy` o `jue 24 → sáb 26` / `Tarde` o `14–19h`) + conteo en vivo en el footer. Si el trial no convence: fallback a Desde/Hasta nativos. Reglas: pasado deshabilitado, `Desde → Hasta` con `Sin límite`/`Todo el día` como defaults, mobile un mes + bottom-sheet.

---

## Responsive design

| Tamaño | Comportamiento |
|--------|---------------|
| Desktop ≥1024px | Mapa **a la izquierda** + sticky (alto de ventana − header), se lleva el resto del ancho (piso 420px) │ lista vertical de cards a la derecha (columna de 688px: 640 de card + 24 de aire por lado, contenido al centro) |
| Tablet 768-1023px | Mapa arriba (bloque de 300px, se va con el scroll) + lista vertical abajo |
| Móvil <768px | Mapa sticky arriba (40svh) + lista vertical abajo |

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
3. ~~Login modal vs página~~ → **Decidido (2026-09-21): modal**, dentro del popup (mantiene la regla sin modal-sobre-modal — ver "Auth wall" en decisiones). **Sin stepper desde 2026-10-05**: el login se resuelve en una pantalla y el contador anunciaba 3 pasos para un recorrido de 1.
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
