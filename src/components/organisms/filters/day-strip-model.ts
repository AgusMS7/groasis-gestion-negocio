/**
 * Groasis — Modelo de la cinta de días del panel de filtros (extraído de
 * `DayStrip.tsx`, regla 1.4.3).
 *
 * Acá vive lo que NO es presentación: la ventana fija de días, la curva del
 * slide con rebote, el formateo de celdas y el contrato del componente. La
 * presentación y los efectos quedan en `DayStrip.tsx`.
 */

/** id de la cinta: el calendario flotante se ancla a este elemento. */
export const FILTER_DAY_TAPE_ID = 'filter-day-tape';

/** Sigla del mes en la celda que abre un mes nuevo (`OCT`). */
export const MESES_CORTOS = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];

/** Iniciales de día de la semana (lunes primero, como los calendarios del port). */
export const DIAS = ['LU', 'MA', 'MI', 'JU', 'VI', 'SÁ', 'DO'];

/**
 * Días que se dibujan hacia cada lado de **hoy**. La ventana es fija (no se
 * reconstruye alrededor del día elegido) para que el scrolleo tenga recorrido
 * real.
 *
 * **Deshacia, la ventana es corta a propósito** (decisión del usuario
 * 2026-10-08: el inicio del rango queda pegado al borde izquierdo, con una
 * celda de aire). Con 60 días para atrás, elegir mañana —que está a una celda
 * de hoy— dejaba el ancla en el índice 1 y la cinta se iba al **principio de la
 * ventana**: se veía agosto y el rango quedaba escondido bajo el difuminado
 * (medido). Como los días pasados no se pueden elegir, 21 días de contexto
 * alcanzan para leer la banda y tres semanas hacia atrás es todo lo que hay que
 * explorar. Hacia adelante sí va el tope entero, que es lo que la selección del
 * calendario permite llegar.
 */
export const DIAS_ANTES = 21;
export const DIAS_DESPUES = 60;

/** Cuántas celdas se mueven por flecha del teclado (un día). */
export const PASO_TECLADO = 1;

/** Índice del día de hoy dentro de la ventana. */
export const INDICE_HOY = DIAS_ANTES;

/**
 * Aire entre el inicio del rango y el borde izquierdo, en celdas (decisión del
 * usuario 2026-10-08). Es lo que hace que el difuminado del borde izquierdo
 * empiece **antes** del bloque y las dos puntas de la cinta se lean igual.
 */
export const AIRE_IZQUIERDO = 1;

/** Duración del slide, en ms. */
export const DURACION_SLIDE = 260;

/**
 * Curva del slide: `easeOut` que **se pasa un poco del destino y vuelve**.
 *
 * Es el gesto que pidió el usuario ("una rueda que busca el valor correcto de
 * izquierda a derecha para acomodarse"): sin el rebote el scrolleo se lee como
 * un teletransporte a otra posición; con él, como una rueda que se acerca, pasa
 * un poco y se asienta.
 *
 * Son dos tramos porque sumarle un seno al `easeOut` no alcanza: la curva base
 * llega a 1 demasiado tarde y la suma nunca pasa de 1 (medido: el recorrido
 * bajaba 1534 → 289 → 286 sin pasarse nunca). Acá el `easeOut` lleva al destino
 * en el 78% del tiempo y el último tramo es el arco de ida y vuelta.
 *
 * `prefers-reduced-motion` no la usa: ahí el salto es seco (ver `desplazarA`).
 */
export function curvaRueda(p: number): number {
  /** Cuánto se pasa del destino. 6% del recorrido. */
  const PASADA = 0.06;
  /** Dónde termina el `easeOut` y arranca el rebote. */
  const QUIEBRE = 0.78;
  if (p >= QUIEBRE) {
    const q = (p - QUIEBRE) / (1 - QUIEBRE);
    // Arco: 0 arriba y abajo (empieza y termina en el destino), con el pico a
    // mitad de camino y algo menos al final para que seasingle y no rebote.
    return 1 + PASADA * Math.sin(Math.PI * q) * (1 - q);
  }
  return 1 - Math.pow(1 - p / QUIEBRE, 2.2);
}

/**
 * Ancho de la celda en px. Va acá como constante y no leído del DOM porque el
 * teclado necesita el paso del scrolleo **antes** de que exista una celda
 * medida (el primer render todavía no la tiene, y leerlo ataría el componente a
 * una medición de layout). Tiene que coincidir con `--day-cell-w` del CSS; si
 * se cambia uno hay que cambiar el otro (el paso es sólo la distancia de
 * desplazamiento, un desajuste de unos px no rompe nada).
 */
export const CELDA_W = 26;

export interface DayStripProps {
  /** Inicio del rango (`yyyy-mm-dd`); `undefined` = sin rango. */
  desde: string | undefined;
  /** Fin del rango; `undefined` = día puntual (o sin rango). */
  hasta: string | undefined;
  /** ¿El calendario está desplegado? (La cinta es la que lo abre.) */
  abierto: boolean;
  /** Abre/cierra el calendario. */
  onToggle: () => void;
  /** id del calendario, para `aria-controls`. */
  calendarId: string;
}

export interface Celda {
  iso: string;
  dia: string;
  weekday: string;
  esHoy: boolean;
  mesNuevo: string | undefined;
  enRango: boolean;
  esInicio: boolean;
  esFin: boolean;
}

export const MESES_LARGOS = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

export function clasesCelda(d: Celda): string {
  const clases = ['day-tape__cell'];
  if (d.mesNuevo !== undefined) clases.push('is-new-month');
  if (d.enRango) clases.push('is-in-range');
  if (d.esInicio) clases.push('is-start');
  if (d.esFin) clases.push('is-end');
  if (d.esHoy) clases.push('is-today');
  return clases.join(' ');
}
