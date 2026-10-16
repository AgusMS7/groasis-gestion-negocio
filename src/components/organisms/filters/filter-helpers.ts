/**
 * Groasis — Parsers y ejes de los campos del panel de filtros.
 *
 * Extraídos de `FilterPanel.tsx`: funciones puras (sin React) que resuelven
 * los ejes de cada renglón de rango —días como offsets desde hoy, hora en
 * minutos con snap a quarters— y el recorte de dominio de Distancia/Precio.
 * Comportamiento intacto: solo cambió el hogar.
 */

import {
  MAX_RANGO_DIAS,
  PASO_HORA_MIN,
  HORA_MIN,
  HORA_MAX,
  MESES_CORTOS,
  addDaysISO,
  diffDays,
  hhmmAMin,
  minAHhmm,
  parseDiaCampo,
  parseHoraCampo,
  todayStr,
} from '@/lib/hero-params';

/** Días que se pueden elegir hacia adelante desde hoy: es el tope del rango. */
export const DIAS_SEGUIR = MAX_RANGO_DIAS - 1;

export function toHHMM(h: number): string {
  return minAHhmm(h * 60);
}

/**
 * Días desde hoy (el eje del campo Día). Antes el eje era el número del día del
 * mes, que obligaba a resolver el mes por contexto en cada paso; con un
 * contador el tope es directo —`DIAS_SEGUIR`, que es lo que permite la selección
 * del calendario— y `+` desde la base es "mañana".
 */
export function offsetDia(iso: string | undefined): number | undefined {
  return iso === undefined ? undefined : diffDays(todayStr(), iso);
}

function isoDesdeOffset(n: number): string {
  return addDaysISO(todayStr(), n);
}

/**
 * El número que mandan las flechas del día es un **offset** (días desde hoy),
 * no el día del mes: así el tope es el del calendario y `+` desde la base es
 * "mañana". Se acota al rango igual que el texto tipeado.
 */
export function parseOffsetDia(raw: string): string | null | undefined {
  const n = Number(raw);
  if (!Number.isFinite(n)) return null;
  return isoDesdeOffset(Math.round(n));
}

/**
 * El campo Día lleva **sólo el número** en el input; el mes va como afijo
 * (`09` + `OCT`), que es donde lo lee de un vistazo y donde la cinta lo tiene
 * con el mismo peso. Meterlo también en el texto lo duplicaba (medido: `09 OCT
 * OCT`).
 */
export function formatDiaNumero(iso: string | undefined): string {
  return iso === undefined ? '' : iso.slice(8, 10);
}

/**
 * Campo Día: el número del día, **con el mes en sigla opcional** (`07`,
 * `07 OCT`, `07/10`). El mes no se exige porque el contexto lo pone la cinta y
 * el calendario, que están en la misma línea; si viene, gana sobre el contexto.
 * No puede haber fecha pasada ni más de `MAX_RANGO_DIAS`; lo que caiga fuera
 * devuelve `null` (texto a corregir) y vuelve al valor al salir.
 */
export function makeParseDia(contexto: string | undefined): (raw: string) => string | null | undefined {
  /** No pasado, y dentro del tope del rango medido desde el contexto. */
  const validar = (iso: string | null | undefined): string | null | undefined => {
    if (iso === null || iso === undefined) return iso;
    if (iso < todayStr()) return null;
    if (contexto !== undefined && diffDays(contexto, iso) > MAX_RANGO_DIAS - 1) return null;
    return iso;
  };
  return (raw) => {
    const t = raw.trim().toUpperCase();
    if (t === '') return undefined;
    // `07 OCT` / `07/10` / `07-10` → el mes explícito manda sobre el del
    // contexto. El separador es **obligatorio**: sin él, un `20` a secas se
    // leería como día 2 del mes 0 (medido: ése era el bug).
    const conMes = /^(\d{1,2})(?:\s*[/.\-]\s*|\s+)([A-Z]{3}|\d{1,2})$/.exec(t);
    if (conMes !== null) {
      const mes = conMes[2];
      const nMes = /^\d{1,2}$/.test(mes) ? Number(mes) : MESES_CORTOS.indexOf(mes) + 1;
      if (nMes < 1 || nMes > 12) return null;
      // El contexto sintético lleva sólo el mes (y el año de hoy), que es lo
      // único que `parseDiaCampo` lee de él.
      const anio = todayStr().slice(0, 4);
      return validar(parseDiaCampo(conMes[1], `${anio}-${String(nMes).padStart(2, '0')}-01`));
    }
    return validar(parseDiaCampo(t, contexto));
  };
}

/**
 * Campo Hora: `9` / `9:30` / `0930` / `14h15`, acotado a las 00–23:45 y
 * **snapeado a quarters**: el paso del spinbox es de 15 minutos, así que un
 * `09:07` tipeado se corrige a `09:15` en vez de dejar un valor que las flechas
 * no pueden reproducir.
 */
export function parseHora(raw: string): string | null | undefined {
  const hhmm = parseHoraCampo(raw);
  if (hhmm === null || hhmm === undefined) return hhmm;
  const min = Math.round((hhmmAMin(hhmm) ?? 0) / PASO_HORA_MIN) * PASO_HORA_MIN;
  const acotado = Math.min(Math.max(min, HORA_MIN * 60), HORA_MAX * 60 + 45);
  return minAHhmm(acotado);
}

/**
 * El número que mandan las flechas de la **hora** son minutos desde las 00:00,
 * pero `parseHoraCampo` lee dos dígitos como horas: sin esto `+` en 00:00 daba
 * 15:00 en vez de 00:15 (medido).
 */
export function parseMinutos(raw: string): string | null | undefined {
  const n = Number(raw);
  if (!Number.isFinite(n)) return null;
  const acotado = Math.min(Math.max(Math.round(n), HORA_MIN * 60), HORA_MAX * 60 + 60 - PASO_HORA_MIN);
  return minAHhmm(acotado - (acotado % PASO_HORA_MIN));
}

/**
 * Recorte de dominio de Distancia/Precio: el mínimo en 0 es "sin piso"
 * (`undefined`, igual que el extremo izquierdo del slider); el resto se
 * guarda literal, incluido el máximo.
 */
export function normalizeRango(maximo: number) {
  return (side: 0 | 1, value: number | undefined): number | undefined => {
    if (value === undefined) return undefined;
    const n = Math.min(Math.max(Math.round(value), 0), maximo);
    return side === 0 && n === 0 ? undefined : n;
  };
}
