# Progreso del proyecto

Estado actual de Groasis. Solo presente y siguiente paso; la historia vive en
`docs/history-2026-09.md`.

---

## Estado general

| Campo | Valor |
|------|-------|
| **Fase actual** | 0 cerrada → Reescritura UI (pantalla `/` desde showcase-port) → Fase 1 |
| **Última actualización** | 2026-10-10. **OAuth usuarios nuevos — backend (hallazgo #14):** implementado el paso de completado pre-creación (`architecture.md §5.6`): `callbacks.signIn`/`redirect` + wrapper `createUser` en `src/lib/auth/index.ts`, `providers.ts` (mapeo de apellido por provider), núcleo `oauth-pending.ts` + cookie httpOnly `oauth-pending-cookie.ts`, contrato `oauth-messages.ts`, Server Actions (`ingestOAuthTicket`/`completeOAuthPending`/`getOAuthPending`) y ruta pública `/oauth/finish`. Sin migración ni tabla nueva. 30 tests nuevos (180 totales), `type-check`/`lint`/`build` OK. **Verificado en navegador real (Google):** el primer login sin cuenta linkeada intercepta y termina en `/?oauth=pending`, **sin crear filas** (`Account`=0, `User` sin cambios) → fail-closed correcto. Bug encontrado y corregido en la verificación: el guard de `signIn` filtraba por `account.type !== 'oauth'` y **excluía Google** (que es `oidc`, no `oauth`) → sin intercepción, el wrapper `createUser` tiraba y Auth.js lo mostraba como `error=Configuration`; ahora filtra por `isOAuthProviderId(account.provider)` (+2 tests de regresión). Falta el wiring del `AuthModal` (Frontend, con #21). *(Detalle previo, 2026-10-09:)* **Revisión de calidad del header (Ronda 20):** el trabajo del header, del modal de auth y del panel de filtros, revisado de punta a punta antes de que lo mire el reviewer. Partimos del último commit (`cc6205d`) y **todo** lo del header está sin commitear: `SiteHeader`, `AuthModal`, `FilterPanel`, `filters/`, los `ui/`, `port.css` y `use-hero-filters`. **(1) Los 5 avisos de CSS del editor, cerrados**: la propiedad estándar ahora va **antes** que el prefijo en los cuatro bloques de `appearance` (`icon-button`, `chip`, el chip chico y `radio`), que es lo que el aviso pedía, y se agregó la que faltaba; `color-adjust`, que **no existe** como nombre propio, pasó a ser `print-color-adjust` con su prefijo; y el recorte de dos líneas del error del modal ya declara `line-clamp` estándar además del prefijo. **(2) El login era el único lado de auth que no era un `<form>`**: el alta lo es desde la ronda 8 y el login era un fragmento con un `Button` suelto, así que `Enter` no hacía nada y no había forma de inicio de sesión para el lector de pantalla. Ahora es un `<form noValidate>` con el CTA en `type="submit"` y un `submitLogin` que repite la guarda de `busy`/credenciales, para que el teclado no sea una puerta atrás a un estado que el mouse no tiene. Medido: `Enter` en el campo de contraseña → `keydown → submit →` "Email o contraseña incorrectos."; el alta sigue avanzando de paso (verificado). **(3) Menos estado duplicado**: `useFiltrosActivos` llamaba a `useHeroFilters` por su cuenta —**una tercera copia** del estado de filtros, con su re-seed y su propio efecto escribiendo la URL, junto a la del hero y la del header—, y ahora recibe la instancia que el componente ya tiene: hay dos estados y no tres, y lo que se comparte es la **función** (el texto y el tacho de cada chip), no el estado. **(4) Duplicados y sobras**: `MESES_CORTOS` estaba en dos archivos y ahora vive una vez en `hero-params`; `nombreServicio` también (antes el hook y el panel buscaban el nombre por su cuenta, y el mismo filtro podía llegar a llamarse de dos maneras); y del estado de arrastre de la fila de chips se fue el campo `eje`, que se seteaba en `null` y nunca se leía (`PILLS_SLOP` subió a módulo, donde no se recrea en cada render). Gates verdes (type-check, lint 0 errores, test 150/150, build). Detalle en `drafts.md` §9 Ronda 20 |
| **Bloqueadores** | Ninguno técnico. **Pendiente:** una vuelta con `next start` (la verificación del panel se midió en `next dev`), una sesión real con lector de pantalla y teclado — el `role="spinbutton"`, los `aria-valuetext` de los estados base (`sin piso`, `sin tope`, `cualquier día`) y el `aria-live` del valor de la fila son contrato, no comprobación — y **decidir el alto del control del panel**: todo mide 36px, pero el usuario pidió "aumentar el alto vertical de los text fields", y subir `--control-h` sube todo junto (el panel iría de 411 a ~455px). OAuth: **backend implementado y verificado en navegador real con Google (2026-10-10)**, falta el wiring del modal (Frontend, con #21). "Olvidé mi contraseña" **diseñado sin implementar** (no hay proveedor de email). Login: `Enter` no avanza (no es `<form>`) — anotado, no se hizo |

---

## Lo que está hecho (Fase 0)

- Visión, stack, arquitectura, requisitos, roadmap: documentados.
- Repo Next.js 16 + TypeScript + Tailwind v4; Prisma 7 + Neon (migraciones al día, RLS en 13 tablas, rol `app_user` sin BYPASSRLS).
- Auth.js v5 (Google + Facebook + email/password, JWT, `/dashboard` protegido, `proxy.ts` con tenant slug).
- CI/CD A1+B2 verificado (branch preview Neon en PRs; push a main solo calidad).
- 218 tests Vitest pasando; `type-check` + `lint` + `build` OK.
- Capa de datos de referencia (`data-layer.md` + `src/lib/domain.ts`); validators Zod de los 6 contratos borrador (`src/lib/validators/`) + mocks (`src/lib/mock/`).
- Workflow de agentes migrado: planner, architect, frontend, developer, reviewer; Skills `groasis-design` y `groasis-assets`; identidad Salvia/Ámbar en `design.md`; UX vigente en `screens.md`; borradores en `drafts.md`.

## Supersedido (no retomar sin decisión explícita)

- UI Forest + Terracota (componentes en `src/components/`, `globals.css`, `portal.html`, prompts Stitch): **obsoleta**. Se reescribe desde `showcase-port` con identidad Salvia/Ámbar.
- `button-showcase/` (build MUI compilado, `AI_COMPONENT_GUIDE.md`, `PROMPT_OPENDESIGN.md`): **obsoleto** (2026-09-21). Fuente única de assets: `showcase-port/`.

---

## Qué sigue

| Tarea | Estado |
|--------|--------|
| **M3 - card del explorer + minicard + "Buscar local"** | ▶ **En curso, rama `feature/explorer-cards-m3`** (11 commits sin pushear + **todo el trabajo de las rondas 2026-11-13, 2026-11-14 y 2026-11-16 SIN commitear**, sin PR; gates OK, 233 tests). **Zona del Explorer (2026-10-21; reparto revisado 2026-11-13):** el mapa va a la **izquierda** (sticky, `100dvh - 64px`) y **se lleva el resto del ancho** (piso 420px); la lista vertical de cards a la derecha ocupa una columna de **688px** (640 de card + 24 de aire por lado, contenido al centro) — así no queda hueco muerto entre el mapa y las cards; la columna del mapa es un **placeholder** con la geometría real hasta M4 (Leaflet + OSM). "Buscar local" volvió al panel como **filtro más** y su foco es transitorio (velo que llega y se va, ~1,2s). Ya están la minicard y los previews (`/preview/explorer`, `/preview/card`; 404 en producción). **REDISEÑO DE LA CARD (2026-10-21, `decisions.md`):** la **foto es una columna a sangre** (176px, de alto completo) con **fotos de prueba reales** (`public/images/mock/`, 10 fotos con créditos; el DTO lleva `coverImageUrl` **provisional**). **Sin cápsulas**: fuera el disco de vidrio del glifo, fuera el badge y fuera la pastilla del estado. La card quedó así: (1) sobre la foto, el **glifo del encaje** arriba a la izquierda —la plenitud ●/◐/○ con **filete blanco** de 1,5px, el patrón de los marcadores de mapa— y al lado la palabra **RECOMENDADA** en versalitas, sin cápsula; (2) el **favorito es una cinta** (abajo); (3) el **estado (chapa contextual)** va en **renglón propio** (la línea toma el color del estado, sin punto de color) y el **nombre comparte renglón con la dirección** (corte medido; ronda 2026-10-23, `decisions.md`), sin pastilla; (4) los **chips tienen tres estados** (lleno salvia = lo elegiste y lo tiene · claro sin borde = lo elegiste y no lo tiene · con borde = lo tiene pero no lo elegiste) y el ícono pasó a ser hermano del label (dentro, el label recortaba el texto: era el "los chips se ven mal"); (5) precio + CTA con el barrido ámbar. **La cinta del favorito** (el asset "folded ribbon to the corner" de Temani Afif, elegido por el usuario): banda que **abraza la esquina** de la card, 24px de ancho, 16px en reposo y 28px guardada, pliegue de 4×6px y corte de 6px; gris en reposo y oro guardada (token `--favorite` `#D4AF37`, decisión 2026-10-23); la caída **baja, se pasa 2px y vuelve** (keyframes de tres tramos, 340ms) y al desguardar el camino inverso; con menos movimiento salta al estado final; el **área de toque** es de 44×44 aunque la forma sea de 24×16; las **partículas** (8 puntos + un anillo) saltan con el **clic**, no con el estado; el **tooltip** ("Agregar a favoritos" / "Quitar de favoritos", `top` con la viñeta del 523) es **sólo al pasar el mouse**. **El glifo elegido es la variante 1** (las otras cinco quedan en `/preview/card` para comparar). Los favoritos son **estado local, sin lógica** (override en el `Explorer`). Verificado en navegador (1440 y 390, sin errores de consola). **Ronda 2026-10-22 (todo sin commitear, ver `decisions.md`):** la comparación a sangre/encuadrada **está cerrada — la foto quedó a sangre** y la variante `encuadrada` se borró del componente y del CSS; el estado es ahora una **chapa contextual** junto al nombre (respuesta del horario derivada —`Abierto · cierra 19:30`/`Cerrado · abre mañana 09:00`— o, con rango elegido, la promesa `Turnos para vos`/`Explorar turnos`; línea entera coloreada sin punto, patrón Google Maps); la card **sólo lleva `Reservar`** (sin WhatsApp ni sublabel `con cuenta`); dirección a 12px, divisor del título a 18px, RECOMENDADA apilada en mobile, distancia junto a la dirección <768px y estado en renglón propio <648px. Verificado: type-check, 231 tests, lint, build y SSR de la home (las 9 cards ya salen con la chapa), y visual en `/preview/explorer` a 1440/390 (la captura de la home real por ancla `#explorer` da un artefacto de pintado en headless; pendiente ojo del usuario en navegador). Docs bajados: `DESIGN.md` §5, `screens.md` (Card/Minicard), `decisions.md`. **BOTONERA `Priorizar por:` (2026-10-23, `decisions.md`):** anatomía asset 253 (`ButtonGroup` reusado tal cual: celdas unidas, separadores alfa) con seleccionada salvia sólida (*Solid salvia: selected states*, misma convención que Cuándo/facet); se retiró el toggle `Solo favoritas` (duplicaba al criterio `Favoritos`; si vuelve: `drafts.md` §4); copy `Priorizar por:` + `Favoritos` y orden visual `Rating · Precio · Distancia · Favoritos` espejando la cascada default. **RONDA 2026-11-13 (zona, barra y foco; `decisions.md`):** la zona se reparte por contenido (el mapa al resto, la columna de las cards 688 con el bloque al centro; antes 46/54 con la lista pegada a la izquierda y un hueco muerto de 114px a 1440 que crecía con la ventana); la botonera deja de flotar y pasa a ser una **barra de resultados** (`9 locales` a la izquierda + `Priorizar por:` a la derecha, hairline abajo); el divisor de sección lleva **la línea al costado**, arrancando justo después del número; `No hay más locales` **desaparece** (sólo existe `Mostrar más` cuando hay más, con un `role="status"` que anuncia el total); y el **anillo del foco y el velo comparten reloj** (el mismo keyframe de 1200ms: medido, la opacidad del velo y el alfa del anillo son idénticos en toda la ventana de salida). Además, **el foco se dispara una sola vez por búsqueda** (bug reportado por el usuario: la card volvía arriba del todo y no se podía scrollear — el efecto dependía de `respuesta`, que es un objeto nuevo en cada render del server, así que cualquier cambio de filtro re-disparaba el scroll y el velo; ahora depende del slug del local). El preview `/preview/explorer` ahora muestra la **zona real** (mapa + lista). Además, **el CTA `Reservar` quedó anclado al fondo de la card** (`margin-top: auto` en `.tenant-card__fila--accion`, 2026-11-13: antes seguía al flujo del contenido y con una card alta por la foto flotaba sobre el borde). Verificado en navegador (1440 y 390). **PENDIENTE:** la **densidad** de la card (mide ~200px: la lista son ~1800px para 9 locales); commit de la rama (sin autorización Git) y ojos del usuario sobre la home real en navegador. **Abierto al cerrar la sesión (2026-11-13):** (1) **«Las card de seguir explorando no tienen el botón de reservar en la posición correcta»** (reportado por el usuario) - **CERRADO (2026-11-16)**: con su captura se vio que el CTA quedaba pegado al borde **izquierdo**. Causa: la fila de acción usaba `justify-content: space-between` con dos hijos (precio + CTA) y **el precio es opcional** (el mock sólo puede sumar los elegidos que el local *ofrece*), así que las cards sin precio (las de *Seguir explorando*) quedaban con un solo hijo y `space-between` lo pegaba al principio. Arreglo: la fila empuja al final (`flex-end`) y el **precio** se separa con `margin-right: auto` → el CTA va **siempre** a la derecha. Medido (Edge/CDP, 1440px, `?servicios=2,4`): antes 352px de hueco a la derecha del botón en las 2 cards sin precio; ahora 0 en las 9. En mobile (390px) no cambia (CTA full-width bajo el precio). Decisión en `decisions.md` (2026-11-16). (2) **`Priorizar por:` reabierto** — **CERRADO (2026-11-14)**: el control de orden pasó a ser un **menú de elección única** (asset 705 del port, `ui/Menu.tsx`): el trigger muestra el valor vigente («Priorizar por: Rating (más alto) ▾») y la lista marca el elegido. Se descartó el "accordion" (es para filtros complejos, y esconder el estado activo es anti-patrón para un control que se toca seguido) y se eligió la opción B (el estándar de listas de resultados — VA.gov, Amazon, Google Maps, Booking). Las etiquetas llevan el **método** (`Rating (más alto)` · `Precio (más bajo)` · `Distancia (más cerca)` · `Favoritos (primero)`) porque el control ordena por una *cascada* y un sustantivo solo prometía más de lo que hace. La barra de resultados **perdió su hairline** (la regla la pone el divisor de sección, a 32px: dos reglas del mismo alfa eran ruido) y la del divisor se queda en el 20% del port. En el camino: `Menu.RadioItem` no cierra el menú al elegir (`closeOnClick: false` en la primitiva) y el foco abría en el primer item y no en el elegido — los dos corregidos. **Segunda vuelta del mismo día (reclamo del usuario: el desplegable era muy grande y los colores no convencían):** las filas pasaron a las del **select** del port (315) — 14px, 34px de alto, radio 6px —, el papel a padding 4px y radio 10px, y las filas pegadas (sin los 4px de separación del port): el desplegable bajó de **180×160 a 153×144**. El elegido pasó del gris (capa de estado al 16%) a **salvia** (`alpha(primary, 8%)` del port, transpuesto) + peso 500, y se oscurece con el puntero o el teclado encima; el teclado sobre una fila no elegida usa la capa de foco del sistema (24%), que sí se ve (WCAG 2.4.7). segunda vuelta: las filas pasaron a las del **select** del port (315) con la **medida del botón** (13px/20px, padding 4px 8px: abrió y el texto no cambió de tamaño) y el papel quedó en **144×120** (venía de 180×160); el origen de la animación pasó a la **esquina superior derecha** (la más cercana al botón: el Grow del port sale del inferior). Verificado en navegador (Edge/CDP): menú, teclado, ratón, anillo de foco, ARIA, los frames de la animación, desktop y mobile. **PENDIENTE:** el commit de la ronda + el PR de la rama `feature/explorer-cards-m3`. Detalle en `decisions.md`. |
| **Sistema de diseño — Ronda A (identidad + cards + ámbar)** | ✅ **Hecho (2026-10-21).** La **geometría** (radios, elevación, líneas, estados) pasa a salir de la referencia — Minimal UI Kit / Material UI 5, el mismo sistema que porta `showcase-port` — y la **identidad** sigue siendo de Groasis. La **card es una pieza**: radio 16, **sin borde**, sombra de 2 capas (contacto + halo); la minicard, lo mismo con radio 12. Las **líneas son alfa** de un neutro (divisor 20%, superficie 16%) y el borde de los controles conserva el paso sólido del port. La **luz**: las cards vertical, lo que flota lateral (menú, popover, dialog). **El ámbar de fondo con texto es el 700 con texto blanco** — y la familia cambió a **naranja quemado (tono 24°)**: el 700 es `#C45308` (4.58:1, AA), el pincel del H1 pasó a máscara con token. **Capas de estado** on-surface 8/16/24%. **Una retroalimentación por acción**: el barrido apaga el outline del port y **invierte el texto con el mismo barrido** (degradado `background-clip: text`). **Iconos**: nunca dibujados ni emojis. Tokens nuevos (`--elev-card`, `--line-*`, `--state-*`) en el paquete y en la app. Verificado en navegador (card, barrido, hero, modal, pincel). |
| **Sistema de diseño — Ronda B (header)** | ✅ **Hecho (2026-10-21).** El header tiene **dos estados**, no una rampa: *sobre la hero* (sin banda, texto blanco) y *scrolleado* (banda cristal 80% + `blur(6px)` + hairline alfa, texto oscuro). El **corte es el borde inferior de la imagen** (y=900) y **el autoscroll, el CTA del hero y los anclas apuntan ahí**, así que el header **llega siempre terminado** (antes el autoscroll aterrizaba 64px antes y lo dejaba sin banda: había que seguir scrolleando para que terminara de armarse). La banda y el texto cambian **juntos** (el texto de golpe: bajarlos juntos deja texto claro sobre banda clara) y la banda **nunca** se superpone a la foto (por eso puede ser cristal: una translúcida sobre la foto oscura salía verde turbio). **La construcción tiene reloj propio (~220ms), no el del scroll**: medido, el texto blanco sobre una banda que se funde sobre la foto pasa de 20.7:1 a 1.5:1, así que esa rampa no tiene ningún momento legible. La sombra es una **elipse** (24px, inset 48px, atada a la banda) que sigue la forma visible (banda o panel). La zona del explorer lleva **64px de aire** (el alto del header) para que el primer resultado no quede bajo la banda. Arreglos de paso: el anillo de foco del header pasa a `neutral-700` (el global daba 2.12:1 y el indicador de foco pide 3:1) y el mapa sticky de la zona lleva `z-index: 2` (en mobile los botones de las cards se pintaban por encima). **Herramienta:** conmutador `?banda=<clave>` para cambiar el color de la banda en la app real (sólo dev). |
| **Shape + Elevation en la identidad** (`design-system/groasis/` §9/§10 + tokens) | ✅ **Hecho (2026-10-05).** Escalas del port transcritas 1:1 con las dos familias de radio (control = pastilla; superficie = múltiplo de 8) y el modelo plano-por-default. `port.css` ahora apunta a los tokens en vez de tener los valores. Ver `decisions.md` |
| **Login + AuthModal al `Button` del port** | ✅ **Hecho (2026-10-05).** Se acaba el tercer estilo de botón; la primaria del modal pasa a `amber-600` + texto oscuro (5.3:1) |
| **6 bugs de la zona pestaña+panel** | ✅ **Hecho (2026-10-05).** Forma desfasada 8px (causa de dos síntomas), barra blanca sobre el hero, panel que no se cerraba al subir, línea del header bajo la pestaña, sombra ausente, ripple recortado en rectángulo. Radio de la pestaña 12→8px. Diagnóstico y plan en `drafts.md` §9 |
| **Ola 4: bulto de la boca, línea y sombra que se mueve** | ✅ **Hecho (2026-10-05).** El morph interpolaba dos números relacionados y el renderer corregía los radios a mitad de camino (el "círculo metido"). Ahora interpola **una sola cantidad**. La banda perdió el hairline y su sombra **se mueve** con el panel. Corregido además un doble `clip-path` que introduje yo. Guard mecánico con 13 tests, verificado rompiéndolo a propósito |
| **Ronda 4: sombra bajo la superficie + feedback inmediato** | ✅ **Hecho (2026-10-05).** La banda pasó a su propia capa (z41) y la sombra a otra (z40): un hijo nunca puede quedar bajo el fondo de su padre, y el `blur` sangraba hacia arriba. Bug encontrado al verificar: `motion` no actualiza custom properties, y con `prefers-reduced-motion` la banda quedaba invisible. **§11 Motion** nueva: el feedback de un control arranca en el primer frame con `easeOut` (medido: 18.2° → 79.5° a los ~105ms) |
| **Ronda 5: la pestaña es superficie, y el ícono no espera** | ✅ **Hecho (2026-10-05).** Fuera el ripple propio del fondo (`useBarRipple`, eliminado) — los botones conservan el del port. El fondo ya no despliega: era un `div` clickeable sin rol ni teclado, o sea un problema de accesibilidad además del pedido. Y el ícono dejó de esperar al accordion al cerrar: leía "¿montado?" (300ms de atraso) en vez de "¿desplegado?". Medido: arranca 49ms después del `pointerdown`, termina a los 216ms, antes del desmontaje |
| **Ronda 6: los wrappers de overlay (`Dialog` + `Menu`)** | ✅ **Hecho (2026-10-05).** El modal aparecía **abajo de la página**: faltaba el `dialog-container` del port (es el que centra). El menú abría en la **esquina** y sus items no tenían click: el CSS peleaba con la geometría de la primitiva. Regla escrita: **el positioner es de la primitiva** (nada de `position`/`inset`/`width`), **el popup va en flujo** para que lo pueda medir, y los límites en `vw`/`vh` |
| **Ronda 7: modal de auth rediseñado** | ✅ **Hecho (2026-10-05).** Sin stepper (era un problema de **concepto**: una estructura de 3 pasos para dos recorridos, y contaba "Listo" como paso), sin título visible pero con nombre accesible que **cambia por vista** (antes decía "Entrar" mientras se creaba la cuenta), con X de cierre, orden de la industria (credenciales → CTA full-width → divider → OAuth apiladas outlined con logo a color → alta al pie). Links con la convención del port 701. El error vive en la banda de la X: **no agranda el popup** |
| **Ronda 8: el login no dependía de una librería rota** | ✅ **Hecho (2026-10-05).** `signIn(..., { redirect: false })` falla de **dos** formas en `next-auth@5.0.0-beta.32`: `200` **sin `Set-Cookie`**, y `TypeError` en `new URL(data.url)` con `data.url = null` **que se traducía en un error falso sobre un login correcto**. Además el login fallido con redirect **navegaba a la página de error de Auth.js en inglés, perdiendo el modal**. Ahora: intento en modo modal (los errores se muestran acá) y, sólo si la sesión **de verdad** quedó, se repite por el path del redirect — el único que escribe la cookie siempre. **Trampa de la API:** `res.ok` es el status HTTP y el server responde `200` también al fallar (`res.error` es el discriminante), y `/api/auth/session` devuelve **`null`**, no `{}`, sin sesión |
| **Ronda 8: desplegable = Popover del port (714)** | ✅ **Hecho (2026-10-05).** Las opciones de perfil usan el Popover con su viñeta, `side=bottom`/`align=end` (medido: `right` del popover = `right` del avatar). Se portó `src/components/ui/Popover.tsx` desde `surfaces/popover.html` con trigger propio. Regla nueva: **un componente nuevo del port tiene que entrar en la lista de herencia de tokens** (`.popover-root`), si no sale sin fondo |
| **Registro en una pantalla** | ✅ **Hecho (2026-10-05).** Una sola vista con **revelado progresivo**: "Tus datos" aparece cuando correo y contraseña quedan completos. Sin navegación, sin stepper (el vertical 698 se descartó por altura en 444px/390). Orden: Correo → Contraseña → Nombre → Apellido → Edad → Género, con el por qué de los 4 datos |
| **Ronda 9: el registro vuelve a ser un recorrido** | ✅ **Hecho (2026-10-07).** Superó la "pantalla con revelado progresivo": el bloque 2 aparecía entero de golpe. Ahora es el **stepper vertical del port (698)**, 3 pasos, un paso abierto, y el paso terminado muestra el valor. Género con el **radio 404** (2 columnas, 1 bajo 420px). Login y recuperación **siguen sin stepper** (no son recorridos) |
| **Ronda 9b: el gesto del 698 y la composición del paso** | ✅ **Hecho (2026-10-07).** El contenido cuelga de **su** rótulo y se pliega con el `StepCollapse` del asset (`.step-collapse` + `setCollapse` + duración automática de MUI: medido 284→0 y 0→260 en ~300ms, sin bulge). `Enter` interceptado a mano porque con los 3 pasos en el DOM el form tiene 3 botones submit. Detalle en `drafts.md` §9 Ronda 9b |
| **Ronda 9c: el pie del paso en dos columnas** | ✅ **Hecho (2026-10-07).** Los botones van **uno al lado del otro** arrancando **en la línea** (`--step-rail-x`), con la separación de 24px entre el riel y la botonera: el aire pasó a ser margen, no `padding-bottom`, para que la línea **termine** en vez de tocar el CTA. Secundario a la izquierda (texto), CTA a la derecha (ámbar, `flex: 1 1 0`). Los dos en `size="large"` para que la fila quede pareja. En `drafts.md` §9 Ronda 9c |
| **Registro: `<form>` real** | ✅ **Hecho (2026-10-07).** CTA `type="submit"`: `Enter` avanza de paso y en el último crea la cuenta. El login tiene el mismo pendiente y no se tocó |
| **`Enter` no avanzaba — falso positivo del harness** | ✅ **Resuelto (2026-10-07).** Con `Input.dispatchKeyEvent type:'rawKeyDown'` Chrome no ejecuta la acción por defecto (que es la presentación implícita del form). Con `type:'keyDown'` sí: advances y el foco va al campo nuevo. La app nunca estuvo rota; el harness sí |
| **PANEL DE FILTROS (Ronda 14: el alto, los extremos compuestos, el día espejo)** | ✅ **Hecho (2026-10-08).** El reclamo era el alto y la causa real no era el campo: la **botonera de Día crecía a 52px** al partirse las etiquetas en dos líneas (medido en 1280, 834, 768, 390 y 360px), con lo que el campo de 36px quedaba a la vista más bajo. Con `flex: 1 1 auto` + `white-space: nowrap` la fila sigue llena, los tres rangos conservan la misma geometría y **no se quita ni una palabra**; los presets de distancia pasaron a `≤2 km`. La **fila de rótulo mide ahora 36px como un control** (antes 20px), con lo que el ícono se fue —el usuario no lo quería— y la escoba volvió a estar en flujo en vez de `absolute`. La titulación es **punto de estado + rótulo + regla + valor a la derecha** (`Palermo`, `8 – 11 oct`, `hasta 23:45`, `Corte +2`), con el rótulo tomado del `list-subheader` del catálogo (asset 513, 14px/500 `neutral-600`); el `aria-live` del día pasó del `<output>` oculto al valor de la fila. Dentro del spinbox, el reparto es `prefijo · valor · unidad` con el **valor centrado en horizontal y vertical** (estaba 8px arriba por `align-items: baseline`) y el `∞` ocupando el lugar del valor con el input detrás. Precio y día pasaron a **116px** (`100.000` + `$` se recortaba con 0,6px de margen). **Bajar desde el estado sin límite da el tope**, no el piso (`∞ --−--> 50 km`, `--−--> $100.000`, `--−--> 23:45`) y el `∞` se alcanza un paso más allá del tope, que ahora existe: el extremo derecho de la barra **es** el máximo real. **El día rompe la regla de los otros tres**: su inicio tiene `∞` por estado base (el primer `+` da hoy y bajar desde hoy vuelve a `∞`) y el **fin es espejo del inicio** (muestra lo mismo mientras no se toque, `−` apagada siempre, no se puede tocar antes que el de inicio); el espejo es de pantalla, la URL no cambia. **Pendiente:** `next start`, lector de pantalla y **el número del alto** |
| **OAuth para usuarios nuevos** | ✅ **Backend hecho (2026-10-10).** Decisión cerrada (paso de completado con cookie firmada, `architecture.md §5.6`). Implementado: `src/lib/auth/oauth-messages.ts` (contrato compartido), `oauth-pending.ts` (núcleo: Zod + JWE + URLs), `oauth-pending-cookie.ts` (cookie httpOnly), `providers.ts` (Google/Facebook con `profile()` que mapea apellido), `index.ts` (`callbacks.signIn` + `redirect` + wrapper `createUser` que mergea el pendiente), `actions.ts` (`ingestOAuthTicket` / `completeOAuthPending` / `getOAuthPending`) y `src/app/oauth/finish/page.tsx`. 30 tests nuevos. **Verificado en navegador real (Google):** primer login sin cuenta → `/?oauth=pending` sin crear filas. **Wiring del modal hecho (2026-10-10, con #21):** `components/organisms/auth/` — `AuthModal` (Dialog + vista + cargando + fallback `?oauth=pending`), `AuthFlow` (estado y vistas), `LoginView`, `ForgotView`, `use-oauth-popup` (popup síncrono, protocolo `groasis:oauth-*`, poll de cancelación, rebote), `popup-watch`, `use-password-auth`, `oauth-steps`, `oauth-copy`, `oauth-marker` (+4 tests). `Dialog` gana `closeDisabled` (X apagada en cargando). Cierra #14/#21 en su parte de OAuth. **Verificado en navegador (Edge/CDP):** alta por `?oauth=pending` en el paso que falta (con y sin apellido), los 4 `oauth-error` con su mensaje, guarda de origen, popup real + "Conectando con Google…" + `Escape`/X bloqueados, cancelación manual, fallback con `window.open` bloqueado, y regresión de email. **Pendiente:** el paso de Google real (login con cuenta viva) lo tiene que hacer el usuario |
| **"Olvidé mi contraseña"** | 🟡 **Designed, sin implementar (decisión del usuario).** La vista existe y el aviso es explícito. Falta proveedor de email, `AUTH_RESEND_KEY` (comentado en `.env) y las acciones `forgotPassword`/`resetPassword` |
| **`src/components/ui/Menu.tsx` sin uso** | ⬜ **Decidido (review 2026-10-10, opción b): se mantiene.** Lo reemplazó el Popover en el desplegable de perfil, pero es primitiva de reserva para Fase 1 (dashboard). Documentado en el propio archivo; `.menu-popover`/`.menu-paper` quedan como estilos de reserva |
| **Ajustar la animación de la silueta** (cerrada → abierta) | ✅ **Cerrado (2026-10-05).** El usuario dijo "la animación del panel ya me gusta"; el plan de la curva/duración queda descartado |
| Verificación visual del Hero en navegador (desktop/mobile/reduced-motion) | ✅ **Cerrada 2026-10-16:** la verificó el usuario con `npm run dev` — era el único criterio de cierre de M1 que faltaba. **Pasada estática 2026-10-10 (review #11):** contratos presentes en código (`aria-live` en valor de sección/hint GPS/conteo CTA, `role="spinbutton"` + `aria-valuetext` en rangos, teclado Flechas/Enter/Escape en los 3 campos, foco que vuelve al input/sort, `prefers-reduced-motion` con kill-switch global + snap en header/scroll/collapse/cinta). **Pendiente sesión manual:** cerrada 2026-10-16 (usuario verificó los 4 puntos: teclado, lector, mobile, movimiento reducido) |
| **Fila del header en `DESIGN.md` §5** (`#FFFFFF` 95% vs `--sage-100` en código) | ⬜ **Contradicción conocida, deliberada.** El header sigue en diseño; se reescribe una sola vez cuando esté terminado, no antes (decisión del usuario 2026-10-05). No tocar hasta entonces |
| T6: Recorte de `hero.webp` en mobile (fondo centrado al 38%) | ⬜ **Preparada para Frontend (2026-09-23)** — pendiente de la sesión Hero; se resuelve junto al arranque de M2 |
| Pantalla principal `/` (screens.md) desde showcase-port + Salvia/Ámbar | ▶ **Sesión silueta 2026-10-05 implementada** — barra rápida + panel = una forma SVG que se transforma. Pendiente: ajustar la animación, y verificar mobile de la silueta (el `ResizeObserver` la recalcula sola, pero no está mirada) |
| Mobile de la barra rápida (<768px) | ⬜ Pendiente de decisión con el usuario (hoy la barra es sólo el toggle centrado; `screens.md` M6 dice bottom-sheet) |
| Verificar CI y carpeta `minimal ui/` | ✅ **Hecha (2026-09-21):** `.github/workflows/ci.yml` existe (7 KB); la carpeta `minimal ui/` ya no existe en la raíz. Pregunta cerrada en `planner_context.md`. |
| Piloto OpenDesign (loop validado 2026-09-21) | ✅ Loop validado; código retirado en reset UI mismo día — la pantalla `/` se reconstruye desde el port (no depende de OpenDesign) |
| Instalar Leaflet+OSM | ✅ **Instalado (review 2026-10-10).** `leaflet` + `@types/leaflet` vanilla (sin `react-leaflet`: el mapa de M4 irá con `dynamic import ssr:false`). Pendiente: el componente del mapa (hito M4) |
| Iniciar Fase 1 (CRUD de dominio + Agenda visual) | ⬜ Pendiente (después de la base UI) |

---

## Plan: pantalla principal `/` (Hero + Header + Explorer + B2B/Footer + Popup)

Se construye según `screens.md` (única pantalla pública detallada), desde `showcase-port` +
tokens Salvia/Ámbar (Skill `groasis-design`, `groasis-assets`), consumiendo los mocks de
`src/lib/mock/` que ya implementan la forma de los contratos (search, tenants, services,
tenantsServices, semáforo de availability). Los componentes base que se construyan acá se
reutilizan en Fase 1.

Dependencias presentes: `@base-ui/react` 1.7, `react-day-picker` 10, `motion`, `date-fns`,
`globals.css` con tokens listo, `layout.tsx` base listo. **Iconos: SVG inline del port, sin
librería npm** (eliminadas `lucide-react`, `@iconify/react`, `material-symbols` el 2026-09-21).
Falta instalar Leaflet (M4) y crear el mock de slots (M5).

| Hito | Contenido | Responsable | Criterio de fin |
|------|-----------|-------------|-----------------|
| M0 | Scaffold: `src/app/page.tsx` con las 4 zonas esqueleto + base de componentes mínima (sin estilos finos) | Frontend | `build` OK; `/` renderiza Hero/Header/Explorer/B2B+Footer en blanco |
| M1 | Hero: Qué (catálogo desde mock services) + Dónde (texto + geolocation opcional) + Cuándo (chips `Hoy/Mañana/Esta semana` + franjas) + CTA `Descubrir ↓` (ancla a `#explorer`; animación fade+slide diferida a M6) | Frontend | Filtros del hero setean estado compartido → URL params; Hero en HTML inicial (SSR, sin bailout) |
| M2 | Header (logo \| `Groasis para tu negocio` \| perfil/sesión Auth.js \| toggle tema oculto sin tokens) + barra específica colapsable con pills resumen + lupita. Login = **modal con steppers del showcase** (decisión 2026-09-21), reutiliza `src/lib/auth` | Frontend | Header sticky, estado de sesión real, pills reflejan filtros |
> **Nota (2026-10-16):** el dark mode (`ThemeToggle`, `use-theme`, tokens oscuros en `globals.css`) fue eliminado del código en esta ronda por decisión del usuario; se retoma en ronda posterior con la identidad oscura completa (tokens + sombras + contraste). Ver `.review/ui-m0-m2-...md` hallazgo #12 (`diferido`).
| M3 | Explorer cards + minicards: 4 secciones desde `runMockSearch`, `Recomendada` destacada (badge "Top Pick"), indicador de encaje (pin + pill + forma, nunca solo color), ♥ display, `Mostrar más` (corte client-side del mock), empty estado "nunca seco" | Frontend | Bloques correctos según filtros; orden por `priorizarPor`; a11y teclado |
| M4 | Mapa Leaflet+OSM: pins (salvia normales / ámbar recomendada), minicard en hover/click, sync hover card↔pin, `Mostrar más` agrega pins | Frontend + Architect | Mapa SSR-safe renderiza los 9 tenants del mock con sync |
| M5 | Popup de reserva: servicios editables (recalcula total), Cuándo slot concreto (mock de slots con `SlotsResponseDTO` + `closest`), profesional, resumen sticky, auth inline (sin modal-sobre-modal, persiste URL/localStorage), WhatsApp toast "en desarrollo" | Frontend + Developer (mock de slots) | Flujo completo sin sesión: popup → auth → vuelve intacto |
| M6 | B2B (`Groasis para tu negocio`) + Footer + responsive 3 breakpoints + states (skeleton loading) + `prefers-reduced-motion` | Frontend | 3 breakpoints OK (≥1024 / 768–1023 / <768 bottom-sheet); sin scroll horizontal |

**Orden:** M0 → M1 → M2 → M3 → M5 (M4 puede ir en paralelo tras M3). M6 cierra.
**Decisiones tomadas:** login = modal con steppers del showcase (2026-09-21); jerarquía del
ámbar la resuelve Frontend por zona vía Skill. Ver `decisions.md`.
**Pendientes de alinear con stack:** resueltos el 2026-09-21 — TanStack Query queda declarado
sin instalar (se instala con server-state real); iconos unificados en SVG del port (0 librerías
npm); `components.json` eliminado. Orden logrado: M0 → M1 → M2 → M3 → M5 (M4 en paralelo tras
M3, instala Leaflet).

---

## Alineación de stack (2026-09-21)

- **ShadcnSpace** reemplazado por **showcase-port + tokens Salvia/Ámbar + `@base-ui/react`**
  en todos los docs (`decisions.md`, `architecture.md`, `setup.md`, `roadmap.md`). Las Skills
  y `code-quality.md` ya apuntaban a esta modalidad desde el reset de UI.
- **Ejecutado 2026-09-21:** desinstaladas `lucide-react`, `@iconify/react`, `cn`,
  `class-variance-authority`, `material-symbols` (0 usos; `cn` redundante con `cn()` local en
  `src/lib/utils.ts`). Eliminado `components.json`. `layout.tsx` sin import de la font de
  iconos; comentario obsoleto de `services.ts` corregido. **Verificado:** type-check, lint, 60
  tests Vitest y `next build` OK. TanStack Query queda declarado, sin instalar (server-state real).
  **Regla nueva:** los iconos del producto son SVG inline provenientes del port, nunca una
  librería npm de iconos.

---

## Métricas

| Métrica | Valor |
|---------|-------|
| Tests | 231/231 Vitest |
| Tablas en BD | 20 (dominio + Auth.js) |
| Migraciones | al día (`migrate status` up to date) |
| CI | verde en push a main; camino de PRs validado |
| Agentes / Skills | 7 agentes (6 de trabajo + workflow-architect supervisor), 2 Skills |
| Documentos de trabajo | 15 (conjunto cerrado, lista canónica en `Groasis/AGENTS.md`) + `history-2026-09.md` / `history-2026-10.md` (histórico) |

---

## Decisiones pendientes (no bloquean Fase 1)

Ver `docs/drafts.md`: favoritas, slots, search, precios (Fase 2/3) y WhatsApp V1/V2 + identidad (Fase 5). Proveedor real-time (Fase 4), email transaccional (Fase 3), ratings externos (Fase 6).

---

## Pendientes de la revisión frontend M0/M1 (2026-09-22)

**Decisiones aprobadas (ver `decisions.md`):**
- D1: Limpieza del middleware — quitar redirecciones a `/dashboard` y `/login` (rutas muertas).
- D2: Iconos SOLAR — excepción aprobada con atribución diferida a M6.
- D3: Animación CTA — diferida a M6 (M1 queda con CTA funcional sin animación).
- D4: `@base-ui/react` reservada; `tailwind-merge` para desinstalar.

**Tareas post-decisiones — completadas (verificado por Reviewer 2026-09-22):**

| Agente | Tarea | Estado |
|--------|-------|--------|
| Frontend | T1: SSR del Hero — `src/app/page.tsx` lee `searchParams` y pasa `initialFilters` al Hero; `useSearchParams` que disparaba el bailout quitado del hook. `GET /` verificado con el Hero en el HTML inicial | ✅ Hecho |
| Frontend | T3: Registro de faltantes del port (iconos SOLAR) en `docs/drafts.md` §7 (D2) | ✅ Hecho — §7 **cerrada 2026-09-23**: la decisión vive en `decisions.md`, el detalle en `history-2026-09.md` |
| Frontend | T6: `clearAll` eliminado de `src/hooks/use-hero-filters.ts` | ✅ Hecho |
| Frontend | T7: Comentarios de `src/app/layout.tsx` y `port.css` corregidos (orden globals→port) | ✅ Hecho |
| Frontend | T9: Verificación visual declarada — correr `npm run dev`, revisar desktop + mobile + `prefers-reduced-motion`, declarar qué se pudo verificar | ✅ Hecho 2026-09-22 — declarada con límites: server-side verificado (SSR `/`, H1 + filtros en HTML inicial, sin bailout, build OK). Confirmación visual del usuario en navegador: **en curso 2026-09-23** |
| Developer | T5: `tailwind-merge` desinstalado de `package.json` | ✅ Hecho |
| Developer | D1: `src/proxy.ts` limpio — sin redirecciones a `/dashboard` ni `/login`; sin `/portal.html`; solo tenant slug + auth básica | ✅ Hecho |
| Developer | D4: `package.json` `_reserved` documenta `@base-ui/react` y dependencias de M2/M5 | ✅ Hecho |
| Architect | D1: Limpieza del proxy validada (sin redirecciones a 404; `isPublicRoute` sin `/portal.html`) | ✅ Hecho |
| Architect | T1: Aprobado que `/` sea dinámica (filtros por URL; SSR híbrido) — build muestra `ƒ /` | ✅ Hecho |

**Revisión de calidad de código (2026-09-22) — cerrada:**

Auditoría del codebase tocado en M0/M1 + validators/mocks, con ronda de corrección
completa (usuario autorizó: "arreglá todos los issues"). Resultado: **0 CRÍTICOS,
0 ALTOS; 3 MEDIOS + 7 BAJOS, todos resueltos el mismo día** — detalle completo en
`docs/history-2026-09.md` ("Revisión de calidad 2026-09-22").

Resumen: homoglifo cirílico en `validators/search.ts` corregido; `parseHeroFilters`
fail-soft por campo con `MAX_DONDE_LENGTH` (120); tests del contrato URL creados
(`src/lib/hero-params.test.ts` + `src/lib/mock/search.test.ts`, 22 nuevos);
mojibake de 5 comentarios de `port.css` corregido; `toggleService` eliminado;
`scroll-behavior: auto` en `prefers-reduced-motion`; popper "Dónde" determinista;
formatos en `Autocomplete.tsx`/`Ripple.tsx`; `MockSearchResponse.nextCursor`
alineado al DTO. Gates: `type-check`, `lint`, 82/82 tests, `next build` y
`GET /?servicios=1,2&dia=hoy` OK (Hero en HTML inicial, sin bailout).

**Nota Reviewer 2026-09-22:** `port.css` recibió fixes menores de compatibilidad CSS
(`appearance: none;`, `print-color-adjust`). El `toggleService` que se marcó como candidato en
esta sección quedó eliminado en la revisión de calidad (fila de arriba).

**Precondición de M2:** el orden DOM actual (Hero antes de `SiteHeader`) no rompe hoy (esqueleto M0), pero `screens.md` exige header sticky transparente→sólido sobre el hero → **dejar anotado como precondición de M2** (reordenar DOM si es necesario).

**Criterios de cierre de la iteración (cumplidos; el informe de revisión que los listaba en §5 se eliminó al quedar usado):**
- `GET /` devuelve Hero completo en HTML inicial (sin bailout ni salto de layout).
- Proxy consistente con D1 (sin redirecciones a 404; sin `/portal.html`).
- `docs/drafts.md` registra excepción de iconos SOLAR (D2).
- Dependencias: `tailwind-merge` fuera; `@base-ui/react` decidida (D4).
- Gates: type-check + lint + test + build OK; verificación visual declarada.
- Firma del Reviewer: sin hallazgos ALTOS ni CRÍTICOS pendientes.

---

## Cierre documental de la sesión Hero (2026-09-23)

La sesión de rediseño del Hero (Frontend + usuario) dejó un informe en la raíz
(`informe-sesion-hero.md`); se consumió y **eliminó** el 2026-09-23, distribuyendo:

- **`screens.md` actualizado:** box con CTA como 4° segmento (composición) + animación
  diferida a M6; wording neutro ya incorporado.
- **`decisions.md`:** excepción SOLAR D2 ya estaba; se limpió el "tarea para Frontend"
  (hecha) y el puntero a `drafts.md`.
- **`drafts.md` §7 cerrada** (propuesta aprobada → sale de borradores, con tombstone).
- **`history-2026-09.md`:** entrada con decisiones de la sesión, excepciones de contraste,
  hallazgos técnicos y faltantes del port.
- **Pendientes abiertos de la sesión:** verificación visual del usuario (en curso) y
  recorte de `hero.webp` en mobile (tarea Frontend, asociada a M2). M2–M6 sin cambios.
