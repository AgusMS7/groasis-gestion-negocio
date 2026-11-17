/**
 * Groasis — Vocabulario y aritmética de fechas y horas (sin dependencias).
 *
 * Hogar único (D-4, 2026-11-16): acá viven los días de la semana, la conversión
 * `hh:mm` → minutos y **el reloj del producto**. No importa Zod, mock, React,
 * Next ni Prisma: lo importa tanto el servidor como el cliente.
 *
 * **El reloj del producto es el de La Plata** (D-1, 2026-11-16). Los locales
 * son de La Plata, así que el reloj del servidor (UTC en el deploy) y el del
 * visitante (su zona) no sirven: el mismo local se leía distinto en el SSR y
 * en la hidratación (error de hidratación en cada carga) y corrido ~3 h en
 * producción (≈6 h/día con el estado equivocado).
 *
 * `ahoraEnLaPlata` es el **único** lugar que lee el reloj y proyecta zona: los
 * consumidores (la chapa de la card) reciben el momento ya resuelto y no
 * tienen reloj propio. La zona por local queda para Fase 2: es el punto de
 * cambio previsto.
 */

import type { DayOfWeek } from '@/lib/domain';

/** La zona horaria canónica del producto (D-1, 2026-11-16). */
export const ZONA_HORARIA_PRODUCTO = 'America/Argentina/Buenos_Aires';

/**
 * Los días de la semana, con la convención de `Date.getDay()` (0 = domingo,
 * domingo primero). **Una sola definición** (D-4/F-19): la usan el mock, el
 * modelo del Explorer y `hero-params`.
 */
export const DIAS_SEMANA: readonly DayOfWeek[] = [
  'SUN',
  'MON',
  'TUE',
  'WED',
  'THU',
  'FRI',
  'SAT',
];

/**
 * `HH:mm` → minutos desde las 00:00 (`09:15` → 555).
 *
 * **Una sola conversión** (D-4/F-19): la usaban el mock (`toMinutes`), el
 * modelo del Explorer (`aMinutos`) y `hero-params` (`hhmmAMin`), con tres
 * copias que podían separarse ante cualquier cambio de parseo.
 */
export function minutosDeHHmm(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

/**
 * El "ahora" del producto: el día del dominio y los minutos, sin zona.
 *
 * Es lo que reciben `estadoAhora` y `respuestaHorario` como argumento: así son
 * funciones puras de su entrada y se pueden probar con un instante fijo y con
 * cualquier TZ del proceso.
 */
export interface MomentoProducto {
  /** El día, en el enum del dominio. */
  dia: DayOfWeek;
  /** Minutos desde las 00:00, en hora de La Plata. */
  minutos: number;
}

/**
 * El formato: `en-US` con `hourCycle: 'h23'` (00..23) — con `hour12: false`
 * algunos motores devuelven "24" para la medianoche y el día se corre.
 */
const FORMATO = new Intl.DateTimeFormat('en-US', {
  timeZone: ZONA_HORARIA_PRODUCTO,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/**
 * El ahora del producto: el día del dominio y los minutos en hora de La Plata.
 *
 * @param instante El momento a leer (por defecto, ahora). Es un instante
 * absoluto: la zona de quien lo mira no entra en el cálculo.
 */
export function ahoraEnLaPlata(instante: Date = new Date()): MomentoProducto {
  const partes = FORMATO.formatToParts(instante);
  const numero = (tipo: Intl.DateTimeFormatPartTypes): number => {
    const parte = partes.find((p) => p.type === tipo);
    return parte === undefined ? 0 : Number(parte.value);
  };
  const anio = numero('year');
  const mes = numero('month');
  const dia = numero('day');
  const hora = numero('hour');
  const minuto = numero('minute');
  // El día de la semana sale del propio calendario (construido en UTC para
  // que no dependa de la zona del proceso): `getUTCDay` de una fecha es su
  // día de la semana, en cualquier lado del mundo.
  const indiceDia = new Date(Date.UTC(anio, mes - 1, dia)).getUTCDay();
  return {
    dia: DIAS_SEMANA[indiceDia],
    minutos: hora * 60 + minuto,
  };
}
