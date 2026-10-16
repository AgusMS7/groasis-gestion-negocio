/**
 * Groasis — Constantes de UI consumidas por JS (hogar único).
 *
 * Números mágicos y duraciones que antes vivían dispersos en componentes y
 * hooks. Se importan, no se redeclaran.
 *
 * Lo que NO vive acá, a propósito: `--feedback-dur` / `--ease-feedback`
 * (DESIGN.md §11). Esos tokens los consume CSS vía `var()` y su fuente única
 * es la identidad (`globals.css`, canónico en `design-system/groasis/tokens.css`).
 * Un espejo JS del mismo valor sería una segunda fuente que puede derivar en
 * silencio — por eso acá solo hay constantes que JS lee de verdad.
 */

/**
 * Duración del gesto de desplegar/plegar el panel del header (ms). Se inyecta
 * como `--panel-dur` en el header, y la transición del `d` (que vive en CSS)
 * la lee de ahí. Comparten duración a propósito: la silueta y el panel son
 * una sola pieza y tienen que moverse como una.
 * Antes era la duración automática del Collapse 708 (`getAutoHeightDuration`),
 * que dependía del alto del panel: el gesto se alargaba en pantallas altas.
 */
export const PANEL_DUR = 300;

/** Curva única del panel para los dos sentidos: mismo gesto, una sola curva. */
export const PANEL_EASE = 'cubic-bezier(0.4, 0, 0.2, 1)';

/**
 * Recorte oculto y visible del despliegue del panel. `inset()` sube desde abajo:
 * 100% = oculto, 0% = completo. El default del CSS (en `.site-header__panel-inner`)
 * es VISIBLE a propósito: `clearClip()` saca el clip inline al terminar de abrir,
 * y si el default fuera 100% el panel desaparecería al cerrarse la transición.
 */
export const CLIP_HIDDEN = 'inset(0 0 100% 0)';
export const CLIP_SHOWN = 'inset(0 0 0% 0)';

/**
 * Umbral de `morph` bajo el cual el panel se cierra solo al subir. 0.15 es
 * apenas perceptible: la banda todavía se lee como salvia, así que el cierre no
 * parece un corte, y para cuando el panel terminó de plegarse la forma ya está
 * casi transparente.
 */
export const HERO_CLOSE_MORPH = 0.15;

/**
 * Umbral del gesto de arrastre de la fila de chips del header, en px.
 * Por debajo es click (borrar el chip); por encima es arrastre.
 */
export const PILLS_DRAG_THRESHOLD_PX = 8;

/**
 * Salida Grow de los poppers (desplegables de Qué/Dónde/Cuándo/Buscar):
 * 195ms con `easeIn` del port. Recién entonces se ocultan con `[hidden]`. La
 * comparten `Autocomplete`, `SuggestControl` y los campos del Hero.
 */
export const POPPER_EXIT_MS = 195;

/* ---------------------------------------------------------------------------
   Popup del OAuth (architecture.md §5.6). El `window.open` va en el gesto del
   click, así que su geometría y el poll de cancelación son constantes del
   hook (`auth/use-oauth-popup.ts`), no números sueltos.
   --------------------------------------------------------------------------- */

/** Ancho del popup del **primer** login (px): la pantalla de login social. */
export const OAUTH_POPUP_WIDTH = 520;

/** Alto del popup del primer login (px). */
export const OAUTH_POPUP_HEIGHT = 680;

/**
 * Tamaño del rebote **silencioso** (Google, paso 6): la ventana existe sólo para
 * que el proveedor emita el código y vuelva al callback; el usuario no tiene
 * nada que hacer ahí.
 *
 * JS **no puede** abrir una ventana minimizada ni mandarla detrás de forma
 * confiable (`window.open` no tiene esos modificadores, y `blur()`/`focus()`
 * dependen de que el SO y el navegador cooperen —medido: en esta máquina no lo
 * hacen). Lo que sí se intenta es el tamaño y la posición, así que la ventana
 * se abre de 1px y **fuera de la pantalla**: si el navegador respeta la
 * geometría, es invisible; si no, al menos es del tamaño más chico posible.
 */
export const OAUTH_POPUP_HIDDEN_WIDTH = 1;

/** Alto del rebote silencioso (px). */
export const OAUTH_POPUP_HIDDEN_HEIGHT = 1;

/**
 * Margen del rebote silencioso respecto del borde (px). Se **suma** al ancho
 * útil (`left = availWidth + margen`) para que la ventana caiga fuera de la
 * pantalla en vez de pegada al borde.
 */
export const OAUTH_POPUP_OFFSCREEN_MARGIN_PX = 16;

/**
 * Cuánto se espera el rebote antes de darlo por fallido (ms).
 *
 * Son dos límites porque los dos rebotes piden cosas distintas al usuario:
 *
 * - **Silencioso** (Google): con el `login_hint` y la sesión abierta, vuelve en
 *   ~1s. 15s es margen de sobra para una red lenta y es sólo una red de
 *   seguridad: sin esto el modal quedaría en "Creando…" para siempre.
 * - **Interactivo** (Facebook): el proveedor muestra un consentimiento que hay
 *   que leer y aceptar (medido), así que el límite tiene que dar tiempo real
 *   para esa ventana — 15s serían más rápido que el propio trámite.
 */
export const OAUTH_REBOUNCE_POPUP_TIMEOUT_MS_SILENCIOSO = 15_000;

/** Cortafuegos del rebote que espera un clic (ms). */
export const OAUTH_REBOUNCE_POPUP_TIMEOUT_MS_INTERACTIVO = 120_000;

/**
 * Cada cuánto se mira si el popup sigue abierto (ms). Es la red de seguridad
 * del cierre manual; la vía rápida es el evento `focus` de la ventana, que el
 * navegador dispara cuando el popup pierde el foco.
 */
export const OAUTH_POPUP_POLL_MS = 500;

/**
 * Margen de gracia antes de declarar cancelado el popup (ms).
 * `/oauth/finish` **también** se cierra solo cuando termina bien, así que hay
 * que darle tiempo al `postMessage` de llegar antes de leer el `closed` como
 * "el usuario lo cerró a mano".
 */
export const OAUTH_POPUP_CLOSE_GRACE_MS = 400;
