# Archivo histórico — Groasis (2026-10)

Registro consultable, fuera del flujo diario. Lo vigente vive en los documentos de
trabajo (lista canónica en `AGENTS.md`, sección Documentación); acá solo historia y
backlog rescatado.

---

## Sesión shape/elevation: la identidad canónica ya decide radio y sombra (2026-10-05, Frontend + usuario)

Partió de una pregunta del usuario —"¿lo que llevamos del header va bien según el sistema
de diseño? quiero coherencia entre redondeados, botones y sombras, y una identidad basada
siempre en el port"— y terminó **agregándole** las dos secciones que faltaban al sistema
de diseño**.

### El diagnóstico

El paquete de marca tenía color y tipografía, pero **no tenía radio ni elevación**. No era
un vacío teórico: se había traducido en cinco valores fuera de escala, todos decidiéndose
por componente y dentro del CSS.

| Dónde | Valor | Problema |
|---|---|---|
| `.hero-cta` | `20px` | Fuera de toda escala del port |
| `.auth-btn--primary/ghost`, `.auth-oauth__btn` | `10px` a mano | No eran el `Button` del port |
| `.site-header__login` | `999px` + `#FFFFFF` crudo | Tercer estilo de botón; violaba `USAGE.md` |
| Sombra de la silueta | `drop-shadow(0 14px 28px /20%)` | Inventada, no era ningún token |
| `TAB_R` | `12` en un `.tsx` | Decisión del usuario escrita como número mágico |

La causa no era descuido: **no había dónde escribir la decisión**. El `:root` de `port.css`
apagaba las sombras del tema (el port viene plano) y el radio base era suyo. Nadie lo había
transcrito al paquete de marca.

### Lo que se decidió

`DESIGN.md` suma **§9 Shape** y **§10 Elevation**, transcritas 1:1 del port. Lo importante
no es la tabla: es la **regla**, que es lo que evita la reinvención.

- **Dos familias de radio que nunca se mezclan.** Control (lo que se aprieta) → pastilla =
  `alto/2`, o `--radius-sm` constante. Superficie (lo que contiene) → múltiplo de 8. Por
  eso un chip, un login y un FAB se leen como familia aunque tengan radios distintos.
- **Plano por default.** Anillo de 1px para lo que está en el flujo; sombra sólo para lo que
  tapa contenido. Una sombra necesita una razón de existir.

Con eso, la pestaña del header pasó de "12 porque sí" a **`--radius-lg` porque es una
superficie** — y el CTA del hero quedó como **excepción nombrada** (es un bloque, no un
botón; su silueta la define la caja contra la que se apoya). El usuario lo dejó así a
propósito: "el CTA es especial, puede permitirse ser diferente".

### Hallazgo técnico: `drop-shadow()` sólo acepta tres longitudes

Al mover la sombra de la silueta a un token con spread negativo, **la sombra desapareció sin
error**: `getComputedStyle().filter` devuelve `none`, la regla es válida, el selector
matchea y `:has()` matchea. La causa: el filtro `drop-shadow()` de Blink acepta offset-x,
offset-y y blur — y **nada más**. Un cuarto valor invalida la declaración entera.

Lo importante es que **el cuarto valor no tiene que ser un spread con signo: un `0`
explícito también lo mata**. O sea, `box-shadow: 0 8px 16px 0 X` anda; llevado a
`drop-shadow(0 8px 16px 0 X)` no se ve nada. Por eso `--elev-float` se guarda sin el `0`,
aunque `box-shadow` lo aceptaría: es la única forma de que el mismo token sirva para las dos
propiedades.

Se ordenaron las hipótesis equivocadas (transición del `d`, especificidad, `:has()`) antes
de medir la propiedad. Queda escrito en `DESIGN.md` §10 y en el comentario del CSS porque es
el tipo de detalle que se vuelve a romper.

### Bugs secundarios que salieron en la verificación

- **Los botones OAuth del AuthModal partían el texto en dos líneas** y con el `min-height`
  del port el botón se estiraba a 62px. El wrap ya existía (a 180px de columna), pero con
  la altura fija del port se hizo visible. Bajados a `size="medium"` (14px) y el grid a
  `minmax(240px, 1fr)`: una columna, 36px.
- **La captura del harness miraba el lugar equivocado.** `Page.captureScreenshot` con
  `clip` usa coordenadas de **página**, no de viewport: sin sumar el scroll, la "verificación"
  de la unión salía de otra parte de la página y daba un falso limpio.

### Estado al cerrar la sesión

- Gates verdes: `type-check`, `lint`, **94 tests**, `build`.
- Verificado en navegador (headless + capturas inspeccionadas): los 7 tokens de radio y los
  5 de elevación llegan computados; `--shape-border-radius` resuelve por el alias; la sombra
  es `none` cerrada y `drop-shadow(rgba(26,31,26,.25) 0 8 16px)` abierta; **las dos uniones
  limpias a 8×** (sin costura ni halo); `tab.bottom == panel.top` (gap 0); login 8px /
  Inter 500 / 36px (30px en mobile, sin scroll horizontal a 390px y 768px).
- **Lo que sigue abierto:** la animación del gesto (duración, curva, peso de cada parte), que
  venía pendiente desde la sesión de la silueta.
- **Contradicción deliberada, abierta entonces:** la fila del header en `DESIGN.md` §5 dice
  `#FFFFFF` (95%) y el código usaba `--sage-100`; se reescribe cuando el header esté
  terminado (verificar vigencia).
- **Descartada:** la guarda mecánica contra la reinvención (un test que verifique que los
  tokens de `globals.css` no divergan de `DESIGN.md`): un test que lee CSS es frágil y no
  frena lo que más duele —un componente nuevo inventando un radio—, que lo frenan las
  reglas y el alias de `port.css`.

> **Nota (2026-10-10):** los pendientes que esta sesión compartía con las siguientes
> —animación/ajuste del gesto, mobile <768px, ripple invisible, huecos del grid, revisión
> del Hero y `hero.webp`— quedan registrados **una sola vez**, con su estado más reciente,
> en «Pendientes y candidatos» de la sesión silueta (al final de este archivo). El plan
> del gesto de esta época: `drafts.md` §9 Ola 3. Lo específico de este cierre quedó arriba
> en «Estado al cerrar la sesión».

---

## Sesión correcciones de la zona pestaña+panel (2026-10-05, Frontend + usuario)

El usuario llegó con una lista de lo que le molestaba —"no sé por dónde empezar, hay
muchísimas cosas que arreglar"— y el trabajo real fue **medir antes de proponer**. La lista
resultó ser de dos tipos: cuatro bugs de correctitud y tres de gusto. Los de correctitud
tenían una causa raíz compartida que nadie había visto.

### El hallazgo que resolvía dos síntomas

La silueta se mide con `getBoundingClientRect()`, que **incluye los transforms**. Y la caja
medida llevaba el transform del reveal (`y: (1 - morph) * 8`). Como el `ResizeObserver` no
se dispara con transforms, la forma se congelaba en la posición del último redibujo: en
banda sólida la barra estaba en `24..64` y la silueta dibujada en `32..72`. Al hacer click
se volvía a medir y la pestaña saltaba 8px — de ahí "empieza en una posición y se baja al
hacer click". Y al bajar la barra con el panel abierto, el panel le tapaba 8px del borde.

**El arreglo:** la caja que se mide no lleva transform; el reveal pasó a un hijo interno
(`.site-header__quick-inner`). Efecto colateral aceptado: el texto deja de moverse 8px al
hacer scroll.

### Los otros

- **La barra blanca sobre el hero:** la silueta no tenía opacidad (siempre 1) mientras el
  contenido sí se ocultaba con el morph. Por eso la foto del hero tenía un rectángulo
  blanco vacío. La opacidad ahora se escribe en el handler de scroll.
- **`motion.svg` no sirve para esto:** `motion` no actualiza el `opacity` de un elemento SVG
  — queda clavado en el valor inicial. Se comprobó midiendo el atributo `style`. La
  silueta escribe la opacidad por DOM.
- **La sombra no podía existir donde debía:** la forma entra 24px en un panel de 529px, así
  que era estructuralmente imposible que proyectara sombra abajo. Además el panel (z 42)
  tapaba la parte que sí llegaba.
- **La banda gris al cerrar (captura del usuario):** el `clip-path` del reveal recortaba el
  panel y **no** el path, así que la sombra sobrevivía a la superficie que la proyectaba.
  Ésta es la clase de bug que sale de poner la sombra en una forma decorativa.

### La sombra: opción A, y un ajuste que hizo falta

Decisión del usuario entre tres: sombra del panel / agrandar la silueta / sin sombra. Fue
**la del panel**. Y el motivo técnico resultó ser el inverso del esperado: `clip-path`
recorta el `box-shadow` del propio elemento (spec), así que una sombra en `box-shadow`
quedaría cortada durante el gesto y saltaría al quitar el clip. Va en un `::after` con
`filter: blur()`, fuera del elemento clipado.

**El primer intento se veía mal y hubo que corregirlo:** con el rect arrancando en
`top: 100%`, la densidad de la sombra subía hacia el medio de la banda y el resultado leía
como un **bloque gris plano**. Se tomó la captura, se miró, y se movió el rect 14px *antes*
del borde para que el blur pusiera la densidad máxima justo en el borde. Ese ajuste de una
línea es la diferencia entre "sombra" y "franja gris".

### Radio de la pestaña: se corrigió una decisión propia

De 12px a 8px. En la sesión anterior se defendió 12px por el precedente de las cards del
port, pero el precedente **literal** de este gesto —el papel del accordion expandido— usa el
base. Y con el panel ya construido, 12 era el único radio distinto en toda la banda: login,
botones del panel, presets de día y campos usan 8. Corregido en `DESIGN.md` §9 y en el
código, con el razonamiento escrito para que no se re-litigue.

### Ripple

El wrap del ripple ya traía `border-radius: inherit` del port — lo que faltaba era que la
barra declarara radio. Con `0`, la tinta (un círculo) se recortaba contra un rectángulo de
640×40 y entraba en las esquinas redondeadas de la pestaña, visible sobre la banda.

### Estado al cerrar la sesión

- Gates verdes: `type-check`, `lint`, **94 tests**, `build`.
- Verificado a 1440, 768 y 390 px y con `prefers-reduced-motion`: `d` idéntica antes y
  después del scroll, opacidad 0 en hero y 1 en banda sólida, wrap 8px 8px 0 0, panel cierra
  solo al subir, uniones limpias a 8×, sombra con caída suave desde el borde, sin scroll
  horizontal, reveal instantáneo con movimiento reducido.
- **Abierto:** la curva y duración del gesto (Ola 3), que necesita que el usuario describa
  cómo se siente el cierre.

### Ola 4 — el bulto de la boca, la línea, y la sombra que se mueve

El usuario mandó un frame del morph y tres observaciones: el costado "como un círculo
metido", la línea de abajo, y que todo cierre tiene que ser animado.

**El bulto era una regla de SVG que no se estaba mirando.** `yJoin` usaba `FLARE_Y` fijo
mientras `ry` interpolaba 0→18. SVG escala los radios de un arco que no alcanzan para cerrar
su cuerda, así que para todo `t < 0.5` el navegador corregía solo. Medido: el ancho que
pintaba el renderer daba `0 → 25.5 → 28.2 → 32.5 → 35.6 → 34.3 → 34.9 → 39.8 → 44` para
`t = 0…1`. Subía, se achicaba y volvía a crecer. No era una interpolación.

**El arreglo definitivo no fue "atar `yJoin` a `ry`"** (que también funciona) sino **dejar una
sola cantidad que interpola**: `ry` y `yJoin` constantes, sólo `rx` variable. La cuerda no
cambia nunca, el radio siempre la alcanza, y no hay nada que el renderer pueda corregir. Las
formas final y cerrada no cambian, porque `rx = 0` es un arco degenerado que SVG dibuja como
línea recta. Medido con el código final: el ancho renderizado es exactamente `rx` en los
nueve pasos, monótono.

**El guard que escribí primero no funcionaba, y eso fue lo más útil de la ronda.** Calculaba
el invariante en vez de leerlo del `d` producido, así que reintroduje el bug de las tres
formas posibles y las tres pasaron. Un guard que no falla es peor que ninguno: da confianza
falsa. El que quedó afirma sobre la salida real y **se verificó rompiéndolo a propósito** —
las tres regresiones lo hacen fallar.

**Y un bug que metí yo.** Al mover el `clip-path` del panel al `panel-inner` (para que la
sombra no se cortara) no moví el JS, que seguía animando el `outer`: dos recortes, el del CSS
en el inner y el inline en el panel. Con eso la sombra quedaba dentro del elemento clipado y
saltaba al terminar el gesto. Segundo ref apuntando al inner.

**La sombra dejó de ser "una sombra del panel" y pasó a ser "la sombra del header, que se
mueve".** El usuario lo pidió así y además es más coherente con la idea de una sola
superficie: es **un** elemento, no un crossfade entre dos. `SiteHeader` publica `--panel-h` y
lo vuelve a 0 al cerrar; el CSS transiciona el `top`. La banda perdió su `border-bottom` de
1px — la sombra lo sustituye, que es justo lo pedido. Verificado en 390 / 768 / 1440 px:
`borde del panel − 14` en los tres.

---

## Sesión silueta de la barra rápida (2026-10-05, Frontend + usuario)

Partió de "terminar la animación de la barra rápida al abrirse" y terminó siendo un
rediseño de la forma. El usuario tenía el comportamiento claro; yo llevaba cinco formas
distintas fallidas. El corte real fue dejar de adivinar la geometría y buscar.

### Decisiones cerradas por el usuario

1. **La forma:** la barra rápida y su panel son **una sola superficie blanca** — la
   pestaña es el panel "guardado". Al abrir, no es que aparezca un panel: es que la
   pestaña **se despliega**.
2. **Los costados son líneas rectas de punta a punta** (radio solo arriba, 12px;
   abajo nunca redondeados, en ninguno de los dos estados). Lo que cambia al abrir es
   la **mitad de abajo** de cada costado: se abre en curva hacia afuera y aterriza
   tangente en el borde del panel. "No se abren del todo": una elipse tendida, no una
   trompeta.
3. **Sin nada que separe pestaña y panel**: sin línea, sin costura, sin sombra en la
   unión.
4. **Mobile:** fuera de alcance por ahora ("para mobile después").

### Cómo se resolvió

El bloqueo era geométrico, no de técnica: en el punto donde el costado vertical de la
pestaña se cruza con el borde horizontal del panel, si ambos están al mismo nivel, es
una esquina de 90°. Redondearla → la salvia muerde la pestaña. Taparla con blanco → el
blanco sale de la pestaña. Un arco de `border-radius` no puede ser tangente a las dos
líneas sin separar sus puntos de tangencia, y el costo lo paga el lateral.

Salida: **la silueta es un único `<path>`** y la animación es el morph de `d` (los dos
estados con los mismos 14 comandos, condición de interpolación de SVG 2 §Paths). La
curva es parte del contorno, así que no tiene que pelearse con ninguna caja. Detalle
completo y alternativas descartadas en `decisions.md` § La pestaña del header es UNA
silueta SVG que se transforma.

### Hallazgos técnicos

- **`sweep-flag` de los arcos:** los dos arcos de la boca van con `0`. Con el derecho en
  `1` el navegador no encuentra la elipse, ajusta los radios por su cuenta y del lado
  derecho sale un escalón en vez de la curva. Pasé un rato buscando el bug en la
  geometría antes de mirar el flag.
- **Radios con la misma proporción:** el error que se repitió cinco veces. Con `rx == ry`
  la curva es una circunferencia y pegada al costado se lee como un bulto. Con los dos
  radios distintos (44×18) se lee como curva.
- **La sombra va en el `path`, no en el panel:** la del panel (`--customShadows-dialog`)
  dejaba 4px de halo arriba de su borde (`24 − 64/2 + 12`) y ese halo cruzaba la unión
  con la pestaña, leyéndose como una línea que las separaba. Corriendo el offset a 20px
  el halo arranca justo en el borde. Al final la sombra quedó como `drop-shadow` sobre
  el path (sigue la forma) y sólo con el panel abierto.
- **`d` como propiedad CSS** verificado en Edge: `transitionProperty: "d"`, 0.3s. Sin
  soporte, el atributo `d` del JSX manda → forma correcta sin morph.
- **`top: 100%` de un hijo absoluto resuelve contra el padding box** del header (64px),
  no contra el border box: por eso el panel arrancaba 1px más abajo y el hairline de la
  banda quedaba justo en la unión.
- Verificación headless con harness CDP propio (click real + medición + capturas al 6×
  de las dos uniones), scripts en `Temp/opencode` (fuera del repo).

### Estado al cerrar la sesión

- Gates verdes: `type-check`, `lint`, **94 tests**, `build`.
- Verificado en navegador: forma cerrada y abierta, columnas simétricas, morph
  interpolando, `tab.bottom == panel.top` (gap 0), sombra sólo con el panel abierto.
- **La forma está aprobada. La animación no:** el usuario pidió "ajustar mucho la
  animación". Queda como primera tarea de la próxima sesión.

### Pendientes y candidatos (no implementar sin cierre)

- **ABIERTO — ajustar el gesto:** cómo se reparte el movimiento entre la silueta y el
  `clip-path` del panel, duración, curva y peso de cada parte. Los números están juntos
  arriba de `silhouettePath` en `SiteHeader.tsx`.
- **ABIERTO — mobile de la barra rápida (<768px):** hoy la barra es sólo el toggle
  centrado. `screens.md` M6 dice bottom-sheet; no se decidió. El `ResizeObserver`
  recalcula la silueta sola, así que no rompe, pero no está mirada.
- **ABIERTO — ripple invisible en el navegador del usuario** (desde 2026-09-24): sigue
  sin diagnosticar. En las capturas headless la tinta SÍ aparece.
- **AJUSTE — huecos en el grid del panel:** el campo Día es alto y el `auto-fit` deja
  columnas vacías debajo. Es composición del panel, no de la silueta.
- Revisión visual del Hero por el usuario (desktop/mobile/reduced-motion) — criterio de
  cierre de M1.
- `hero.webp` en mobile (fondo al 38%) — tarea T6 de la sesión Hero.

---

## Cierre de la intervención de workflow (2026-10-10)

- **Modelos del reviewer actualizados** (verificados antes de asignar con `free-models.ps1`
  + invocación real de los dos): primario `openrouter/nvidia/nemotron-3-ultra-550b-a55b:free`,
  fallback único `openrouter/thinkingmachines/inkling:free`. Cadena declarada en los dos
  lugares donde vive el modelo del reviewer: `.opencode/opencode.json` y frontmatter de
  `.opencode/agents/reviewer.md`. Salen de la cadena `gemma-4-31b-it`, `inkling-small` y
  el Ultra por ruta Zen. `temperature: 0.1` del reviewer se mantiene (rol auditoría →
  repetibilidad; OpenRouter pasa temperatura). Nota: el test por ruta OpenRouter mostró
  ~13 tool calls seguidos sin abandonar (el "abandona a los ~5" es de la ruta Zen) —
  buen augurio para el reviewer, que es tool-heavy.
- **Conjunto cerrado armonizado** — resuelve el hallazgo abierto desde el cierre del
  2026-09-22 (`history-2026-09.md:456-460`): había tres listas que no coincidían
  (`AGENTS.md` sin lista, `planner.md` con 12 que incluían `planner_context`/`drafts`, y
  la tabla de `planner_context.md` con otros 12 que los excluían a sí mismos). Lista
  única y canónica en `AGENTS.md` (sección Documentación): los 12 del planner +
  `setup.md` + `workflow.md` + `dbml-reference.md`; los `history-*` quedan como registro
  histórico consultable, no documentos de trabajo. `planner.md`, `planner_context.md` y
  `workflow-architect.md` dejan de enumerar y referencian `AGENTS.md` — hogar único.
  Referencias al número viejo alineadas: `progress.md` (métrica), `design.md` (puntero)
  y los encabezados de los dos `history-*`. `workflow-architect.md` también actualizado:
  el cierre registra en el history del mes en curso.
- Preservado: la regla "hogar único por documento" de `planner.md`, los punteros a
  `schema.dbml` → `prisma/schema.prisma` y la función de `planner_context.md` como
  memoria del razonamiento vivo. Descartado: las enumeraciones duplicadas y la cita
  "Lista explícita por `AGENTS.md:59`" (AGENTS.md no contenía lista). No se toca
  `history-2026-09.md:457` ("los 12 del planner"): es el hecho vigente a esa fecha.
- **Deduplicado el bloque de pendientes de este archivo:** los ítems comunes figuraban en
  dos cierres (sesiones shape/elevation y silueta, ambas 2026-10-05). Queda un solo bloque
  —«Pendientes y candidatos» de la sesión silueta, el más reciente—. Lo único del primer
  cierre se conserva en su propia sección «Estado al cerrar la sesión» (la contradicción
  de `DESIGN.md` §5 y la guarda mecánica descartada), y en el lugar del bloque eliminado
  queda un puntero con el plano del gesto (`drafts.md` §9 Ola 3). Nada se descartó.

---

## Cierre de la intervención de workflow (2026-10-15)

- **Modelos free por agente actualizados** (según decisión 2026-10-15 en `docs/decisions.md`):
  planner `openrouter/thinkingmachines/inkling:free` (fallback muse-spark);
  architect `opencode/muse-spark-1.3-contributor-free` (fallback deepseek-v4.1-flash-free);
  developer `opencode/deepseek-v4.1-flash-free` (fallback mimo-v2.6-flash-free);
  frontend `opencode/space-bunny-free` (fallback gemma-4-31b-it:free, sin cambios);
  reviewer `openrouter/thinkingmachines/inkling:free` (fallback nemotron-3-ultra-550b-a55b:free;
  temp 0.1 intacta); workflow-architect `opencode/muse-spark-1.3-contributor-free`
  (fallback inkling-small:free). `settings.smallModel` → `opencode/nemotron-3.5-lightning-free`
  (big-pickle retirado por slot rotativo no-determinístico).
- **Sincronizados** `.opencode/opencode.json` y frontmatter de `planner.md`, `developer.md`,
  `reviewer.md`, `workflow-architect.md` (arquitect y frontend sin cambios de titular).
- `nemotron-3.5-super-vl-free` ingresa como **reserva de visión/documentos** (watchlist; no titular
  por DeepSWE 24.65 e IFBench ~71). `cat-jam-free` declarado sin datos (no asignable).
- `research/free-models.md` revisado a 2026-10-15: altas deepseek/super-vl/cat-jam; baja step-5
  (muerto por invocación real); big-pickle marcado como slot rotativo; MiMo marcado como entrena.
- **Preservado:** hogar único del modelo en frontmatter `.md`; conjunto cerrado de docs sin
  cambios; `history-2026-09.md` no tocado.
- **Descartado:** step-5-preview-free de todas las cadenas (planner, workflow-architect y sus
  fallbacks en opencode.json); big-pickle de `smallModel`.

---

## Cierre de la intervención de workflow (2026-10-16, workflow-architect)

- **Causa:** en sesión nueva el reviewer no encontraba proyecto ni su `.review/` (como si no
  tuviera instrucciones). Verificado: `Groasis/` no es repo Git (el `.git` vive en
  `groasis-gestion-negocio/`, rama `feature/header-auth-filtros`) y no existía `AGENTS.md` en
  la raíz, así que el grounding (`groasis-gestion-negocio/AGENTS.md`, sección Dónde estás
  parado) no se auto-cargaba y los `git branch/diff` del Paso 5 fallaban desde la raíz.
- **Cambio 1 — `Groasis/AGENTS.md` creado** (puntero mínimo, sin duplicar): raíz como cwd,
  producto/plantilla/`.review/`, Git con workdir en `groasis-gestion-negocio/`, rutas
  explícitas, y `groasis-gestion-negocio/AGENTS.md` como reglas globales que mandan.
- **Cambio 2 — `reviewer.md`: bloque Sesión cero** antes del Inicio: verificar cwd, listar
  `.review/`, resolver tema rama ↔ `.review/<tema>.md` (si no hay 1:1, preguntar), recién
  después Inicio y rango.
- **Preservado:** `reviewer.md` íntegro (solo inserción), `AGENTS.md` del producto, `.review/`
  y rama actuales. **Descartado:** nada. Los cambios no tocan el repo del producto
  (raíz fuera del repo: no ensucian su `git status`).
- **Pendiente (requiere sí):** disciplina anti-desborde de alcance del reviewer (no crea
  funciones; audita rango, estandariza, asigna; micro-ajuste solo con autorización) — diff
  exacto propuesto al usuario, sin implementar.

---

## Cierre de la intervención de workflow — alcance del reviewer (2026-10-16)

- **Comprobación (pedida por el usuario):** el `.review/ui-m0-m2-...md` declara alcance UI
  M0/M2 y fuera de alcance Mapa M4, Fase 1+ y recuperación de contraseña; aun así contiene
  hallazgos que generan trabajo nuevo fuera del rango (#13 instala Leaflet M4, #12
  implementa dark-mode + ThemeToggle + `use-theme`, #14 re-trabaja backend OAuth, #15 sigue
  como hallazgo pese a estar diferido). Patrón confirmado: reviewer como generador de
  trabajo, no solo auditor.
- **Cambios en `.opencode/agents/reviewer.md`** (autorizados, criterio de redacción propio):
  `## Correcciones` → `## Correcciones (regla de alcance)` — audita rango declarado
  (código, documentación, bugs, casos de uso/límite, comentarios, estructura por
  `code-quality.md`); no crea funciones ni agrega comportamiento; pone sobre rieles y asigna
  a un solo agente; ciclo halla → corrigen → verifica; corrección propia solo con
  autorización explícita (micro-ajustes reversibles); lo fuera de rango va a `drafts.md` o se
  declara fuera de alcance sin bloquear el cierre. Auto-revisión: solo con autorización
  explícita (se elimina el "hallazgo obvio" como vía libre). Formato: hallazgos con
  `asignado a`, más `### Alcance y rango` y `### Mapa de Dependencias y Paralelismo`
  obligatorio (sutura con `AGENTS.md`). Conjunto cerrado: hogar corregido a
  `groasis-gestion-negocio/AGENTS.md`.
- **Verificado:** frases permisivas viejas eliminadas del reviewer (grep sin restos);
  `Groasis/AGENTS.md` y bloque Sesión cero intactos; cambios fuera del repo del producto.
- **Preservado:** resto de `reviewer.md`, `AGENTS.md` del producto, `.review/` y rama.
  **Descartado:** nada.
- **No tocado (se reporta, no se ejecuta):** `planner.md` y `architect.md` aún dicen que
  `docs/` "es dinámica" — contradice el conjunto cerrado. Alineado el 2026-10-16 con el sí
  del usuario: ambos ahora remiten a la lista canónica de `AGENTS.md` (conjunto cerrado) y
  exigen confirmación antes de usar un documento fuera de la lista como fuente; se conserva
  la robustez ante proyecto en formación (trabajar con los que existan). Grep final sin
  restos de "dinámica"/"lista fija" en agentes.

---

## Sesión worktrees: regla de trabajo en paralelo, sesión cero en agentes y reparación tras reset ajeno (2026-10-20, workflow-architect + usuario)

Objetivo: normalizar el trabajo en paralelo con Git worktrees como **regla del proyecto**
(docs + agentes + herramientas), y después reparar los daños que dejó un `git checkout
main` + `git reset` de otro agente sobre cambios no commiteados.

**Decisiones del usuario:** (1) se adopta Git worktrees como mecanismo de concurrencia
explícita, no improvisación por turno; (2) ante la pregunta "¿no basta con hacer `cd` al
worktree?", se verificó que **no**: el worktree replica solo `groasis-gestion-negocio/`
y no tiene `.opencode/` (agentes, Skills, modelos) ni `Groasis/AGENTS.md`, por lo que
lanzar opencode desde ahí arranca el agente **sin su grounding**; (3) se descarta
duplicar `.opencode/` y `AGENTS.md` en cada worktree y se adopta la **opción A**: la
**raíz de sesión sigue siendo `Groasis/`** y la ubicación del worktree se inyecta al
agente con `--prompt`, trabajando con **rutas absolutas**.

**Regla asentada:** el trabajo en paralelo se activa solo si hay otra tarea de código en
curso; el clone principal es territorio ocupado mientras tanto; en modo paralelo el
**Planner** crea la rama y el worktree; un worktree por rama; `.review/`,
`showcase-port/`, `design-system/` y los artefactos de mesa viven **solo en la raíz
original**; el agente del worktree **nunca cambia de rama en el clone principal**.

**Qué cambió y dónde vive cada conocimiento:**
- `groasis-gestion-negocio/docs/workflow.md` — nueva sección «🔀 Trabajo en paralelo con
  worktrees» (entre «Estrategia de Ramas» y «Convenciones de Commits»): principios,
  ubicación y nombres, checklist de setup por worktree, registro, tabla de herramientas,
  ciclo de vida, errores típicos y excepción vigente. **Fuente de verdad de la regla.**
- `groasis-gestion-negocio/AGENTS.md` — excepción de raíz en «Dónde estás parado»; nueva
  sección «Trabajo en paralelo (worktrees)» con territorio, Planner como creador y la
  regla de raíz de sesión; `.review/` anclado a la raíz original en «Revisiones».
- `Groasis/AGENTS.md` — matiz de «se opera desde esta raíz» con la excepción worktree
  (fuera del repo: no lo afecta un reset del repo del producto).
- `.opencode/agents/developer.md`, `frontend.md` — paso 0 «Verificá dónde estás
  trabajando» (rama + worktree, no operar con cwd equivocado, no `git switch` en el
  clone principal, artefactos en la raíz original) y nota de worktree en la sección Git.
- `.opencode/agents/architect.md` — paso 0 de verificación de ubicación.
- `.opencode/agents/planner.md` — paso 0 de inicio (estado de worktrees, modo paralelo,
  responsabilidad de crear worktree y rama), nota en asignaciones y chequeo de limpieza
  de worktrees vivos en el cierre (Paso 10).
- `.opencode/agents/reviewer.md` — Sesión cero (workdir = worktree que contiene la rama,
  `.review/` siempre en la raíz original), «Descubrí el rango» reescrito con
  `git worktree list` como primer paso, y commits de corrección en la rama, en su worktree.
- `.opencode/agents/workflow-architect.md` — la regla de worktrees agregada a «Reglas
  del sistema que protegés» (no aplica paso 0: este agente no corre en worktrees).
- `Groasis/groasis-wt.ps1` (nueva) — `new` / `remove` / `list` + registro
  `.groasis-wt.json` (fuera del repo) como fuente de verdad slug → rama → puerto.
  `new` adjunta a una rama existente o la crea desde `origin/main`, asigna puerto libre
  3001-3010 y corre el checklist; `remove` tiene red de seguridad (dirty, sin pushear,
  merge vía `gh`, puerto en uso); `list` es el mapa de despacho.
- `Groasis/open-agent.ps1` — lanza **siempre desde la raíz** (nunca `cd` al worktree);
  con `-Root <slug>` inyecta la ubicación por `--prompt` (ruta del worktree, ruta del
  repo, comando `git -C ... branch --show-current`, prohibición de tocar el clone
  principal y de mover `.review/`); el título de la pestaña sigue indicando el worktree.
- `Groasis/run-groasis.ps1` — parámetros `-Root` / `-Port`; puerto 3000 en el principal
  y el registrado en cada worktree; menú condicional.

**Bugs corregidos durante la intervención:** (1) `groasis-wt.ps1` y `run-groasis.ps1`
no parseaban en PowerShell 5.1 sin BOM → reescritos con BOM UTF-8; (2) `list` marcaba
falsos huérfanos por normalizar `/` vs `\` → corregido; (3) `new` no admitía ramas ya
existentes → ahora las adjunta; (4) el `AGENTS.md` raíz decía que la sesión "opera desde
su worktree", contradiciendo la opción A → corregido.

**Reparación tras el daño ajeno:** otro agente commiteó sobre `main` y ejecutó un `reset`
que llevó por delante cambios no commiteados de esta sesión. Verificación commit por
commit (incluidos los colgantes de `git fsck`): **ningún commit contenía la sección de
worktrees ni las reglas de `AGENTS.md`** — se habían perdido. Reparado: `docs/workflow.md`
restaurado desde `HEAD` (el intento de escritura previa lo había dejado con mojibake y
BOM) y reimplantada la sección; reglas de worktree reaplicadas en `AGENTS.md` del
producto; `AGENTS.md` raíz reescrito con la opción A. **Falsa alarma descartada:** el
commit colgante `012cd72` resultó tener **árbol idéntico** a `9b410f0` (ya commiteado y
pusheado en `feature/mock-explorer-prep`), o sea que **no se perdió trabajo de código**;
el diagnóstico inicial fue erróneo por no comparar los árboles. `main` quedó limpio en
`a8c92a1` = `origin/main`.

**Verificado:** los 6 agentes tienen paso 0 de ubicación y la referencia a la raíz
original de `.review/`; las 3 herramientas parsean y corren en PowerShell 5.1; el
worktree `explorer-cards-m3` (rama `feature/explorer-cards-m3`, puerto 3001) quedó con
`npm install`, `.env` copiado y Prisma generado, y el clone principal intacto en
`feature/mock-explorer-prep` con la rama y el remoto sincronizados.

**Preservado:** todo el trabajo de código del Developer (nunca estuvo perdido); el
protocolo de revisión en `.review/`; las Skills `groasis-design` y `groasis-assets`; la
identidad de los agentes; la rama y el worktree del Frontend.
**Descartado:** la opción B (duplicar `.opencode/` y `AGENTS.md` en cada worktree) y la
opción C (grounding en la config global de opencode): el usuario eligió explícitamente la
opción A.
**Pendiente (requiere autorización):** commitear la documentación a `main` (excepción
docs→`main`) para que la regla no vuelva a perderse ante un `checkout`/`reset` de otro
agente. El trabajo del Developer no se toca: no hay commit pendiente de su parte.

---

## Sesión modo secuencial: se retira el trabajo en paralelo como norma (2026-10-20, workflow-architect + usuario)

**Decisión del usuario:** el proyecto trabaja **secuencialmente**. Los Git worktrees pasan
a ser una **excepción bajo demanda**, no un flujo. El worktree `explorer-cards-m3` y su
rama `feature/explorer-cards-m3` quedaron **eliminados**; el trabajo del Frontend sigue
pendiente (9 decisiones abiertas, D1–D9) pero sin código escrito.

**Por qué (razones técnicas, no preferencias):**
1. **Grounding partido:** el worktree replica solo `groasis-gestion-negocio/`; no hereda
   `.opencode/` (agentes, Skills, modelos) ni `Groasis/AGENTS.md`. Lanzar opencode desde
   ahí arranca el agente **sin su grounding**. La opción A (sesión en la raíz + rutas
   absolutas) lo sortea, pero deja al agente operando fuera de su cwd — un modelo frágil
   que ya produjo contradicciones entre agentes ("tu cwd debe ser el worktree" en
   `developer`, `frontend` y `architect`).
2. **Colisión de BD sin resolver:** dos ramas que tocan Prisma/schema a la vez chocan en
   la base de desarrollo. El modo secuencial lo elimina por completo.
3. **Evidencia de uso:** el worktree se creó y se dejó vacío (cero commits, cero cambios).
   La infraestructura funcionó; el modo no se usó.
4. **El paralelismo real ya existe:** varias ramas `feature/...` conviviendo con PR a
   `main` cubren la necesidad sin que dos agentes trabajen sobre el mismo disco.

**Qué se eliminó:** worktree `Groasis-wt-explorer-cards-m3/` (directorio físico),
rama `feature/explorer-cards-m3` (verificada sin commits únicos y nunca pusheada) y su
entrada en `.groasis-wt.json`. El clone principal queda con **un solo worktree** (él
mismo) y las ramas `main` + `feature/mock-explorer-prep` (PR #6 abierto).

**Qué cambió y dónde vive cada conocimiento:**
- `groasis-gestion-negocio/docs/workflow.md` — la sección pasó de «regla obligatoria» a
  «Trabajo en paralelo con worktrees (excepción, no norma)»: abre declarando la
  filosofía secuencial, explica el porqué técnico, y deja las reglas del modo paralelo
  como **condicionales de uso**. Se conserva el detalle operativo (ubicación, checklist,
  puertos, registro, herramientas, ciclo de vida, errores) porque sigue siendo válido
  **cuando** el modo se active.
- `groasis-gestion-negocio/AGENTS.md` — la sección «Trabajo en paralelo (worktrees)» pasó
  a «Modo de trabajo (secuencial)»: una tarea a la vez en el clone principal; los
  worktrees solo con pedido explícito del usuario y razón concreta.
- `Groasis/AGENTS.md` — los worktrees quedan descritos como "no se usan en el flujo
  normal"; se mantiene la regla de que la raíz de sesión nunca cambia.
- `.opencode/agents/developer.md`, `frontend.md`, `architect.md` — el paso 0 se simplificó:
  se verifica **la rama** (no rama+worktree), se avisa si hay trabajo ajeno sin commitear
  en el clone, y el worktree queda como excepción mencionada en una línea.
- `.opencode/agents/planner.md` — el paso 0 pasa a verificar el estado del repo y que el
  clone no esté ocupado; el despacho en paralelo queda como excepción con decisión
  explícita del usuario.
- `.opencode/agents/reviewer.md` — se quitó la lógica de "ubicar la rama con
  `git worktree list`" del paso 5 (el rango se descubre en el checkout) y se simplificaron
  las tres menciones al worktree en el protocolo de `.review/`.
- `.opencode/agents/workflow-architect.md` — la regla del sistema ahora declara el modo
  secuencial y deja las tools "en pausa" (existen y funcionan; sus menús son
  condicionales).
- `Groasis/groasis-wt.ps1` — cabecera y mensajes marcados como **herramienta de
  excepción**; el mensaje de `list` sin worktrees ahora dice el flujo real ("una tarea a la
  vez, en el clone principal, sobre su rama").
- `Groasis/open-agent.ps1`, `Groasis/run-groasis.ps1` — cabeceras actualizadas: el flujo
  normal es sin `-Root`; el soporte de worktrees queda como excepción documentada.
- `sesion-frontend-m3-cards.md` — §0 (dónde trabajar), la tabla de ramas, §9 (al
  retomar) y §10 (checklist de arranque) reescritos al modo secuencial: se espera el
  merge del Developer (PR #6) y después se crea `feature/explorer-cards-m3` desde `main`
  actualizado en el clone principal.
- `sesion-planner-m3-explorer.md` — corregida la mención al worktree: la rama no se
  creó y el orden de merge queda explícito.

**Preservado:** el trabajo de código del Developer (`feature/mock-explorer-prep`, 5
commits, PR #6 abierto) intacto; las 3 tools (`groasis-wt.ps1`, `open-agent.ps1`,
`run-groasis.ps1`) **en pausa, no eliminadas** — funcionan y son la vía rápida si alguna
vez hace falta el modo paralelo; el protocolo de `.review/`; las Skills; la identidad de
los agentes; el commit `64dce83` con la primera versión de la sección de worktrees.
**Descartado:** el worktree `explorer-cards-m3`, la rama `feature/explorer-cards-m3`, el
registro `.groasis-wt.json` (vacío) y el directorio hermano `Groasis-wt-explorer-cards-m3/`.
**Pendiente:** ninguno de documentación. La ronda del Frontend (D1–D9) sigue esperando el
merge del Developer; el orden acordado se respeta.

**Verificado:** los 6 agentes tienen el paso 0 coherente con el modo secuencial; las 3
tools parsean y corren en PowerShell 5.1 (`list` sin worktrees, `open-agent.ps1` sin
`-Root` → cwd `Groasis/`); no quedan referencias al slug `explorer-cards-m3` ni al
directorio del worktree en ningún archivo; un solo worktree en `git worktree list`; `main`
sincronizado con `origin/main`.

**Nota posterior (mismo día):** el usuario mergeó el PR #6 del Developer
(69f5f4d) mientras esta intervención corría. El commit de documentación se rebasó
sobre el main nuevo sin conflictos (el merge solo tocaba src/) y quedó en
7c060ea. El archivo de sesión del Frontend se actualizó en consecuencia: la ronda ya
puede arrancar sobre main actualizado, sin esperar merge.

---

## Sesión ubicación del AGENTS.md: las reglas globales viven en la raíz del workspace (2026-10-20, workflow-architect + usuario)

**Pregunta del usuario:** había dos AGENTS.md (uno en la raíz del workspace, otro en el
repo) y no quedó claro cuál manda. Decisión: **las reglas globales viven en la raíz**
(Groasis/AGENTS.md), y el del repo queda reducido a un puntero.

**Por qué la raíz (verificado en el binario de opencode v1.19.3, no supuesto):** opencode
arma el conjunto de instrucciones como dedupe([<config>/AGENTS.md] + todos los AGENTS.md
desde el cwd hacia arriba, con parada en la raíz del proyecto), y **si el cwd está fuera
del proyecto, no busca ninguno**. Nuestro cwd es siempre Groasis/ (la raíz del
workspace), que **no es** un repo git. Por lo tanto:
- Groasis/AGENTS.md → se carga **siempre** (100% de los casos).
- groasis-gestion-negocio/AGENTS.md → se carga solo si el cwd está dentro del repo.
- .opencode/AGENTS.md → **nunca**: 0 ocurrencias de esa ruta en el binario. Descartada.

**Restricción de Next.js (leída del código, 
ext/dist/server/lib/generate-agent-files.js):**

ext dev escribe con writeAgentFiles(projectDir) → path.join(projectDir, 'AGENTS.md'),
o sea **siempre en el repo**. Si el archivo no existe, lo **recrea con solo el bloque
nextjs** (línea 112). Por eso el del repo **no se elimina**: se reduce al bloque nextjs
(que Next.js mantiene solo, vía upsertAgentRulesBlock, que preserva el contenido
alrededor) más un puntero a la raíz. Comprobado por simulación del upsert: el puntero
sobrevive a la reescritura del bloque.

**Qué cambió:**
- Groasis/AGENTS.md (raíz) — pasó a ser el **único** archivo de reglas: dónde estás
  parado, modo de trabajo (secuencial), Git (regla absoluta), revisiones, calidad de
  código, documentación (conjunto cerrado con los 15 documentos), Skills, clasificación
  del conocimiento, fuentes de verdad, UI vs UX, y el mapa del workspace. 155 líneas.
- groasis-gestion-negocio/AGENTS.md — reducido a 20 líneas: bloque nextjs (auto-
  gestionado) + puntero explícito a Groasis/AGENTS.md y la regla de no copiar reglas.
- Los 6 agentes (.opencode/agents/) — las 14 referencias a
  groasis-gestion-negocio/AGENTS.md pasan a Groasis/AGENTS.md.
- docs/planner_context.md, docs/workflow.md, docs/decisions.md, docs/design.md,
  docs/progress.md — referencias de AGENTS.md sin ruta hechas explícitas
  (Groasis/AGENTS.md), porque desde un documento del repo la forma corta ya no era
  unívoca. history-2026-10.md **no** se reescribió: el historial describe el pasado.

**Preservado:** todas las reglas globales (nada se perdió al mover), el bloque nextjs y su
auto-gestión, la lista canónica de 15 documentos, y el registro histórico intacto.
**Descartado:** .opencode/AGENTS.md como ubicación (nunca se carga).
**Nota de proceso:** durante esta sesión un reemplazo de texto por lotes written en
PowerShell corrompió docs/decisions.md y docs/progress.md (cada s pasó a i); se
detectó con git diff y se restauró desde Git, y los cambios se re-aplicaron uno por uno
con coincidencia exacta. La corrupción no llegó a commitearse.

---

## Frontend: MiniMax M3.1 Flash free retirado → Claude Haiku 5.5 pago con trigger 83K (cliff 100K) (2026-10-22, workflow-architect + usuario)

**Causa:** el 2026-10-22 terminó la ventana free de MiniMax M3.1 Flash en las dos
rutas. Zen devuelve `Model minimax-m3.1-flash-free has been deprecated. Use
deepseek-v4.1-flash-free instead.` y OpenRouter devuelve `The free launch period for
MiniMax M3.1 Flash ended on Oct 22, 2026. The :free variant has been retired`. La
cadena de fallback reintentó el mismo modelo y el agente frontend quedó bloqueado.

**Decisión:** frontend pasa a `openrouter/anthropic/claude-haiku-5.5` (pago, OR) con
fallback `opencode/glm-5.3-flash-free`. Haiku gana en coding (LLM Stats 40,2 vs 32,5),
velocidad (175–236 vs 67 t/s) y tiempo por tarea; GLM 5.3 Flash gana en tool use
(28,3 vs 20,3), diseño (Design Arena 1319 vs 1300) y AutomationBench (60% vs 35%). Los
índices globales estaban a ~2 puntos; el que supera a Haiku en coding/global es
GLM-5.3 completo, no el Flash. El fallback free (Flash) cubre tool use, diseño y
automatización sin costo adicional.

**Cap:** `provider.openrouter.models."anthropic/claude-haiku-5.5".limit` =
`{ context: 107000, output: 24000 }` (clave V1; `providers` plural se ignora). El límite
real de Haiku 5.5 en OR es 1M/128K y el escalón 5x arranca en >100K de prompt. OpenCode
calcula el umbral de compactación como `usable = context - maxOutputTokens`, con
`maxOutputTokens = min(output, 32K)`; el `buffer` de 20K no entra en esa fórmula salvo
que el modelo declare `limit.input` (Haiku no lo declara). Con 107K/24K el umbral es 83K
reales: `isOverflow` compara contra los tokens reportados por el proveedor, no contra el
estimador `chars/4`. El trigger no se pone en 100K porque la compactación se evalúa
después de la respuesta y el resumen manda el historial viejo; con `keep.tokens: 25000`
el resumen queda en ~97K y el prompt real máximo en ~98K (83K + hasta ~15K de tool
output), con 2–3K de margen bajo el escalón. Un paste manual mayor a ~15K tokens puede
pasarse; no hay garantía sin bajar más el trigger. Evidencia: la sesión frontend real
tenía 95% de requests >100K y contexto máximo de 755K; el cap evita esa tarifa. La
compactación es lossy: conserva los últimos 25K (`keep.tokens` migra a
`preserve_recent_tokens`), resume el resto en ≤4K (`SUMMARY_OUTPUT_TOKENS = 4096`) y
trunca tool outputs recientes a 2.000 chars.

**Cambios:**
- `.opencode/opencode.json` — modelo y fallback de `frontend`; nuevo bloque `provider`
  (V1, singular).
- `.opencode/agents/frontend.md` — `model` del frontmatter.
- `.opencode/research/free-models.md` — BAJA de `minimax-m3.1-flash-free` con causa y
  reemplazo; notas operativas marcadas.
- `groasis-gestion-negocio/docs/history-2026-10.md` — este registro.

**Preservado:** el historial anterior de MiniMax y `space-bunny` (describe el pasado); la
configuración de compactación (`keep.tokens: 25000` activo como
`preserve_recent_tokens`; `buffer: 20000` migra a `reserved`, pero no aplica sin
`limit.input`).
**Descartado:** `minimax-m3.1-flash-free` como modelo de agente y
`deepseek-v4.1-flash-free` como fallback del frontend.

**Reemplazado el mismo día:** el cap de 83K produjo ~4 compactaciones en un prompt
de frontend; ver la sección siguiente.

---

## run-groasis.ps1: sin `-Root` siempre clone principal, menú de worktrees eliminado (2026-10-22, workflow-architect + usuario)

**Causa:** la tool ofrecía un menú de worktrees incluso cuando no había ninguno, y
el flujo normal del proyecto es secuencial en el clone principal. El menú invitaba
a un modo que ya es excepción.

**Cambios:**
- `Groasis/run-groasis.ps1` — sin `-Root` resuelve siempre el clone principal; se
  eliminó el menú de worktrees; `-Root <slug>` queda solo para un worktree
  registrado. Se agregó `Resolve-ProjectPath`, `Push-Location`/`finally
  Pop-Location`, validación de `npm` y error claro antes de `npm` si el slug no
  existe ("No hay worktrees registrados…").

**Preservado:** `-Port`, el soporte de worktrees como excepción, el BOM y el
funcionamiento de las otras dos tools (`groasis-wt.ps1`, `open-agent.ps1`).
**Verificado:** parser OK; sin `-Root` opera sobre
`Groasis/groasis-gestion-negocio/`; `-Root __nope__` falla antes de `npm` con el
mensaje esperado.

---

## Frontend: Haiku 5.5 descartado por compactación → Muse Spark 1.3 Contributor + GLM 5.3 Flash pago (2026-10-22, workflow-architect + usuario)

**Causa:** Haiku 5.5 con el cap `107K/24K` dejó el trigger de compactación en 83K
reales. En una sesión de frontend compactó ~4 veces dentro de un mismo prompt: el
modelo no retenía el hilo y el trabajo se volvía iterativo sobre un historial
resumido. El límite real de Haiku es 1M/128K, pero el escalón de precio 5x empieza
en >100K de prompt y descaparlo no era una opción barata.

**Decisión:** frontend pasa a `openrouter/meta/muse-spark-1.3-contributor` (pago,
OR) con fallback `openrouter/z-ai/glm-5.3-flash` (pago, OR). Sin cap manual en
`opencode.json`: OpenCode usa el contexto real del modelo (Muse 1M/943K; GLM Flash
1M/943K) y la compactación automática conserva los últimos 25K.

**Por qué:**
- Muse Contributor: $0.10/$0.20, cache read $0.002, 1M/943K, 60 req/min; entrena
  con prompts/completions (el usuario aceptó ese contrato). DeepSWE 75,4, Terminal
  88,8, SWE-Atlas 59,4, MRCR 98,5/98,1: coder + retriever fuerte y contexto largo.
- GLM 5.3 Flash pago: $0.0052/$0.1985, cache read $0.0052, 1M/943K. Es el fallback
  barato y agéntico; su riesgo conocido es tool use (0/100 en el índice OpenCode
  free por thought-loop), por eso va segundo, no primero.
- Haiku descapado costaría ~$15,6 en la sesión larga de referencia, contra ~$0,96
  de Muse y ~$1,42 de GLM Flash. MiniMax pagó ~$35,8 y no tiene caching implícito
  en OR. La comunidad no confirma a Muse como mejor en diseño/branding y lo reporta
  inestable; la mitigación es el diseño conversacional obligatorio del frontend,
  `groasis-design` y la revisión. Si falla en la práctica, los siguientes
  candidatos son MiniMax pago (mejor señal en diseño por referencia) y Haiku
  descapado.

**Cambios:**
- `.opencode/opencode.json` — `frontend.model` → Muse Contributor; fallback → GLM
  5.3 Flash pago; se elimina el bloque `provider.openrouter.models` de Haiku
  (quedó sin uso).
- `.opencode/agents/frontend.md` — `model` del frontmatter.
- `.opencode/research/free-models.md` — nota de la ruta paga de Muse y del fallback
  GLM; la BAJA del free se mantiene como historia.
- `groasis-gestion-negocio/docs/history-2026-10.md` — este registro.

**Preservado:** la configuración de compactación (`keep.tokens: 25000`); el
historial de Haiku y MiniMax; los demás agentes sin cambios.
**Descartado:** Haiku 5.5 como modelo del frontend y su cap de 83K; GLM 5.3 Flash
free como fallback del frontend (sigue siendo el titular del planner).

**Verificado:** `opencode models` lista ambos IDs; `opencode debug config` muestra
`frontend` con Muse y el fallback GLM; `opencode debug agent frontend` resuelve
`openrouter/meta/muse-spark-1.3-contributor`; el JSON parsea sin errores y el
bloque `provider` ya no existe.