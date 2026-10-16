/**
 * Groasis — Modelo del renglón de rango del panel de filtros (extraído de
 * `RangeControl.tsx`, regla 1.4.3).
 *
 * Acá vive lo que NO es presentación: el vocabulario del renglón
 * (`RangeValue`, la barra, el `∞`), los números de la repetición al mantener
 * apretado y la regla pura de qué flecha vive (`flechasVivas`, con tests).
 * La presentación queda en `RangeControl.tsx` (`RangeControl`) y
 * `Spinbox.tsx` (`Spinbox` + `FlechaPaso`).
 */

/**
 * Valor de un campo de rango: número (km, $) o texto ordenable
 * (`yyyy-mm-dd` y `HH:mm`: el orden lexicográfico de ambos es el cronológico).
 */
export type RangeValue = number | string;

/** Configuración de la barra que va en el medio del renglón. */
export interface RangeControlBar<T extends RangeValue> {
  min: number;
  max: number;
  step?: number;
  /** Nombre accesible base de los thumbs (`… desde` / `… hasta`). */
  ariaLabel: string;
  /** Texto del value-label por thumb. */
  format: (value: number) => string;
  /**
   * Texto del value-label de cada lado en el estado **sin límite** (decisión
   * del usuario 2026-10-08). Va por barra porque lleva la unidad: `∞ km` en
   * distancia no puede ser el mismo texto que el precio. Sin esto el thumb
   * mostraría el máximo real, porque `∞` y el tope ocupan el mismo punto del
   * riel.
   */
  sinLimite?: readonly [string, string];
  /** Extremo de la barra → valor del campo (`undefined` = sin límite). */
  fromBar: (side: 0 | 1, value: number) => T | undefined;
  /** Valor del campo → posición de la barra (se acota al rango). */
  toBar: (side: 0 | 1, value: T | undefined) => number;
  /**
   * Se activó al arrastrar **más allá de un extremo**: es el paso final al
   * estado sin límite (decisión del usuario 2026-10-08). El extremo del riel es
   * el máximo real y recién pasándose de él se llega al `∞`.
   */
  onMasAlla?: (side: 0 | 1) => void;
}

/**
 * Símbolo de "sin techo". Es un estado, no un valor tipeable. Exportado porque las
 * barras declaran el texto de su value-label en ese estado (sinLimite).
 */
export const INFINITO = '∞';

/* ---------------------------------------------------------------------------
   MANTENER APRETADO — la convención, con sus números.
   ------------------------------------------------------------------------ */

/**
 * Espera antes de que la repetición arranque.
 *
 * 300ms, no los 450ms del `NSStepper`: con un paso de $500 o de 15 minutos, medio
 * segundo de "no pasa nada" se lee como que el botón no funciona y la gente
 * aprieta otra vez (el reclamo: "tengo que mantener apretado dos veces"). Sigue
 * siendo un long-press —no se dispara con un click— pero entra antes.
 */
export const ESPERA_LARGA_MS = 300;
/** Ritmo del primer paso repetido. */
export const RITMO_INICIAL_MS = 80;
/** Ritmo más corto al que se llega acelerando. */
export const RITMO_PISO_MS = 35;
/** Cuánto se acorta el ritmo en cada paso (×0.8 = 20% más corto). */
export const DECAYO = 0.8;

/** Igualdad de orden: números por valor, textos por su orden lexicográfico. */
export function compareValues(a: RangeValue, b: RangeValue): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  const sa = String(a);
  const sb = String(b);
  return sa < sb ? -1 : sa > sb ? 1 : 0;
}

export interface EstadoFlechas {
  masVivo: boolean;
  menosVivo: boolean;
}

/**
 * Qué flecha vive.
 *
 *  - `+` en el de inicio: el `0` es el piso y no hay "sin techo" para él, así
 *    que vive salvo en el tope; en el **día** (cuya base es `∞`) vive en el
 *    tope también, porque un paso más devuelve el extremo al estado sin límite.
 *  - `+` en el de fin: vive mientras tenga valor, **incluido en el tope**: un
 *    paso más allá del tope es el `∞`. Sólo se frena en el extremo de fin del
 *    día (`finEspejo`), donde no hay un `∞` al que ir.
 *  - `−` en el de inicio: el `0` no baja (sin negatividad). En el día baja
 *    hasta el piso y el piso devuelve el extremo al `∞`.
 *  - `−` en el de fin: el `∞` **sí** baja, y al tope real se frena. En el día el
 *    mínimo es el **día de inicio** (su espejo), así que la flecha se apaga
 *    exactamente cuando el extremo vuelve a igualarlo y se activa en cuanto se
 *    aleja: es la misma regla que el de inicio en su piso.
 */
export function flechasVivas(args: {
  side: 0 | 1;
  current: number | undefined;
  min: number;
  max: number;
  estadoBaseInfinito: boolean;
  finEspejo: boolean;
}): EstadoFlechas {
  const { side, current, min, max, estadoBaseInfinito, finEspejo } = args;
  const masVivo =
    side === 0
      ? current === undefined || current < max || estadoBaseInfinito === true
      : current !== undefined && (finEspejo === true ? current < max : true);
  const menosVivo =
    side === 0
      ? current !== undefined && (estadoBaseInfinito === true || current > min)
      : finEspejo === true
        ? current !== undefined && current > min
        : current === undefined || current > min;
  return { masVivo, menosVivo };
}

export interface EntradaPaso<T> {
  current: number | undefined;
  side: 0 | 1;
  delta: number;
  min: number;
  max: number;
  base: number;
  step: number;
  estadoBaseInfinito: boolean;
  finEspejo: boolean;
  /** Cómo se resuelve el número que mandan las flechas (casi siempre `parse`). */
  resolver: (texto: string) => T | null;
}

export type SalidaPaso<T> = { avanzo: true; valor: T | undefined } | { avanzo: false };

export interface SpinboxProps<T extends RangeValue> {
  id: string;
  /** Nombre accesible ("Distancia en kilómetros desde"). */
  ariaLabel: string;
  /**
   * Tooltip del extremo (`Desde` / `Hasta`). Va **abajo**: arriba chocaba con
   * la fila de presets y tapaba el control de al lado (decisión del usuario
   * 2026-10-08).
   */
  hint: string;
  /**
   * El extremo está desactivado: no recibe foco, no se puede escribir ni
   * apretar flecha, y el control se ve atenuado. Es el renglón de **Mi
   * ubicación**, que no tiene sentido sin un centro del que medir (decisión del
   * usuario 2026-10-08): el panel lo desactiva mientras el campo esté vacío.
   */
  disabled?: boolean;
  /**
   * 0 = extremo de inicio, 1 = de fin. Define el estado base (0 contra `∞`), el
   * tope y qué flecha se deshabilita en el límite.
   */
  side: 0 | 1;
  /** Texto canónico (valor formateado); se muestra mientras no se edita. */
  text: string;
  /**
   * Valor canónico **como número**, en la unidad del campo (km, minutos desde
   * las 00, pesos, **días desde hoy**). No se puede derivar de `text`: el precio
   * formateado es `10.000` y la hora es `09:15`, y ninguno de los dos es un
   * número parseable. `undefined` = estado base (sin filtro).
   */
  current: number | undefined;
  parse: (raw: string) => T | null | undefined;
  /**
   * Cómo se resuelve el número que mandan las flechas. Por defecto es `parse`,
   * y casi siempre lo es: el eje del spinbox coincide con su texto. El día es
   * el caso donde **no** — su eje son los días desde hoy (para que el tope sea el
   * del calendario y `+` desde la base sea "mañana"), mientras que el texto que
   * se tipea es el día del mes. Sin esto, `+` en Día se resolvía como el día 1
   * del mes en vez de mañana.
   */
  parseStep?: (raw: string) => T | null | undefined;
  onValue: (value: T | undefined) => void;
  /** Paso de `+`/`−` (km: 1, precio: 500, hora: 15 min, día: 1). */
  step: number;
  /**
   * Valor con el que arranca `+` en el extremo de inicio cuando está en su
   * estado base (el "primer paso siempre"). Es también lo que **se muestra** en
   * ese estado: `0` en km/precio/hora y hoy en el día.
   */
  base: number;
  /** Piso y tope del `+`/`−`, y el `aria-valuemin|max`. */
  min: number;
  max: number;
  inputMode?: 'numeric' | 'text';
  /** Afijo delante del número (`$`). */
  prefix?: string;
  /** Afijo entre el número y las flechas (`km`, `hs`, `OCT`). */
  suffix?: string;
  /** Etiqueta accesible de `+` / `−` ("Sumar un kilómetro"). */
  stepLabels: { plus: string; minus: string };
  /** Texto que anuncia el lector cuando el extremo está en su estado base. */
  baseHint?: string;
  /**
   * El campo necesita la **caja ancha** (116px en vez de 100). Es por el valor
   * más largo que tiene que mostrar, no por la unidad: `100.000` mide 49,4px y
   * con el prefijo `$` y el aire de los dos lados necesita 73,4 de los 74 que
   * deja una caja de 100 — 0,6px de margen, que es donde el texto se veía
   * recortado (medido)—. La usan el precio y el día.
   */
  ancho?: boolean;
  /**
   * El estado base de este extremo es **`∞`** y no `0` (decisión del usuario
   * 2026-10-08, sólo para el día). Cambia tres cosas juntas, porque son la
   * misma idea:
   *
   *  - el campo muestra el `∞` donde iría el número, como el de fin;
   *  - el primer `+` da **`base`** (hoy, el primer día real del calendario) y
   *    no `base + step`: no hay un día anterior a hoy, así que "un paso" desde
   *    "cualquier día" es hoy y no mañana;
   *  - `−` en el estado base no hace nada (no hay a dónde bajar) y, una vez
   *    con valor, bajar hasta el piso devuelve el extremo al estado `∞`.
   */
  estadoBaseInfinito?: boolean;
  /**
   * Este extremo de **fin es espejo del de inicio** (decisión del usuario
   * 2026-10-08): lo usa sólo el día. Tres consecuencias, que son la misma idea
   * —`undefined` acá significa "lo mismo que el de inicio", no "sin tope"—:
   *
   *  - su `+` se frena en el tope (60 días) en vez de dar el `∞` como en km,
   *    precio y hora: no hay un estado sin tope al que ir;
   *  - su `−` **no** baja desde el estado sin límite: no hay nada por debajo del
   *    espejo, y bajaría a "un día" con el de inicio en `∞`, que es un filtro
   *    que no se puede leer;
   *  - su `−` se apaga sólo cuando llega a su mínimo —el día de inicio— y se
   *    activa en cuanto se aleja, igual que el `−` del de inicio en su piso.
   */
  finEspejo?: boolean;
}

/**
 * Un paso de `+`/`−` sobre el valor canónico, sin efectos: dice si avanzó y
 * con qué valor. Es el `bump` del `Spinbox` sin el `onValue` — la misma
 * máquina, testeable sin React.
 *
 * Las reglas con decisión de usuario viven acá y tienen test propio:
 * bajar desde el estado sin límite da el máximo permitido, `+` desde la base
 * da el primer paso, un paso más allá del tope es el `∞` (salvo espejo).
 */
export function calcularPaso<T>(e: EntradaPaso<T>): SalidaPaso<T> {
  const { current, side, delta, min, max, base, step, estadoBaseInfinito, finEspejo, resolver } = e;
  if (current === undefined) {
    if (side === 1) {
      // `∞` → el **tope**: el último valor real, un paso antes del `∞`.
      if (delta >= 0) return { avanzo: false };
      const parsed = resolver(String(max));
      return parsed !== null ? { avanzo: true, valor: parsed } : { avanzo: false };
    }
    if (delta <= 0) return { avanzo: false };
    const parsed = resolver(String(estadoBaseInfinito === true ? base : base + step));
    return parsed !== null ? { avanzo: true, valor: parsed } : { avanzo: false };
  }
  // Estado base `∞` (día): bajar hasta el piso devuelve el extremo al `∞`.
  if (estadoBaseInfinito === true && delta < 0 && current <= min) {
    return { avanzo: true, valor: undefined };
  }
  const next = Math.min(Math.max(current + delta, min), max);
  if (next === current) {
    // Tope del extremo: un paso más y el extremo deja de acotar. Sólo lo
    // hacen los extremos que tienen estado sin límite más allá del tope.
    if (delta > 0 && finEspejo !== true && (side === 1 || estadoBaseInfinito === true)) {
      return { avanzo: true, valor: undefined };
    }
    return { avanzo: false };
  }
  const parsed = resolver(String(next));
  return parsed !== null ? { avanzo: true, valor: parsed } : { avanzo: false };
}
