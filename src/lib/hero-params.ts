import { z } from 'zod';

/**
 * Groasis — Filtros rápidos del Hero (M1) con URL params como única fuente.
 *
 * Qué/Dónde/Cuándo del hero setean los mismos params que la barra específica
 * (M2) y el explorer (M3) van a leer. Vacío = sin filtro (param ausente).
 * Validación con Zod en el límite (URL → filtros), según code-quality §5.
 *
 * Cuándo son RANGOS reales (decisión 2026-09-24): `desde/hasta` (yyyy-mm-dd;
 * sin `hasta` = día puntual) + `horaDesde/horaHasta` (HH:mm; iguales = hora
 * puntual). Los presets del hero/panel son atajos que escriben rangos; las
 * etiquetas se derivan comparando (`Hoy` vs `jue 24`), sin param extra.
 * Alineado al contrato draft (`validators/search.ts`: cuando/hora).
 */

export const dayPresetSchema = z.enum(['hoy', 'manana', 'semana', 'mes']);
export type DayPreset = z.output<typeof dayPresetSchema>;

export const slotPresetSchema = z.enum(['manana', 'tarde', 'noche']);
export type SlotPreset = z.output<typeof slotPresetSchema>;

export const DAY_PRESETS: ReadonlyArray<{ value: DayPreset; label: string }> = [
  { value: 'hoy', label: 'Hoy' },
  { value: 'manana', label: 'Mañana' },
  { value: 'semana', label: 'Esta semana' },
  { value: 'mes', label: 'Este mes' },
];

export const SLOT_PRESETS: ReadonlyArray<{ value: SlotPreset; label: string }> = [
  { value: 'manana', label: 'Mañana' },
  { value: 'tarde', label: 'Tarde' },
  { value: 'noche', label: 'Noche' },
];

/** Franjas en horas concretas (los presets escriben estos rangos). */
export const SLOT_HOURS: Record<SlotPreset, readonly [string, string]> = {
  manana: ['09:00', '12:00'],
  tarde: ['12:00', '19:00'],
  noche: ['19:00', '23:00'],
};

/**
 * Ventana del slider doble de hora (cubre las 3 franjas).
 *
 * El rango va de las 00 a las 23 (decisión del usuario 2026-10-08): el filtro
 * no acota por abajo, y los presets de franja siguen asignando sus horarios
 * (Mañana/Tarde/Noche), que **no cubren todo el slider** a propósito —no tiene
 * que haber locales abiertos a las 3am.
 */
export const HORA_MIN = 0;
export const HORA_MAX = 23;

/** Límite de caracteres de `donde` (tope del contrato; mismo valor en el setter). */
export const MAX_DONDE_LENGTH = 120;

/** Tope de los sliders de la barra específica (M2): `MAX` = sin límite. */
export const MAX_DISTANCIA_KM = 50;
/** Decisión 2026-09-24: 20k quedaba corto (Color a $10k, combos ~$22.7k en el mock).
 *  2026-10-08: 50k quedaba corto para el preset "Max $100k"; el tope sube a 100k. */
export const MAX_PRECIO = 100000;

/* ---------------------------------------------------------------------------
   PASOS — dos familias distintas y deliberadamente distintas (decisión del
   usuario 2026-10-08):

   - El **spinbox** (las flechas del extremo) es el control de precisión: pasos
     finos y obvios, 1 en 1.
   - La **barra** del medio es el control de recorrido: pasos más gruesos, para
     no tener que apuntar a 100 posiciones. En el precio va de 1000 mientras el
     spinbox va de 500, así que un valor tipeado puede caer **entre** dos pasos de
     la barra; el thumb se para ahí exacto (medido: la barra no redondea el
     valor que le llega, sólo redondea lo que el usuario arrastra).
   ------------------------------------------------------------------------ */

/** Spinbox · un día. */
export const PASO_DIA = 1;
/** Spinbox · un kilómetro. */
export const PASO_DISTANCIA_KM = 1;
/** Spinbox · $500. */
export const PASO_PRECIO = 500;
/** Spinbox · 15 minutos. */
export const PASO_HORA_MIN = 15;

/** Barra · un kilómetro. */
export const PASO_DISTANCIA_BARRA_KM = 1;
/** Barra · $1000. */
export const PASO_PRECIO_BARRA = 1000;
/** Barra · una hora (la barra de hora va en horas, no en minutos). */
export const PASO_HORA_BARRA_H = 1;

/**
 * Filtros de la URL y del borrador (fuente de verdad del Hero, el header y el
 * panel). Vocabulario plano de querystring a propósito — el vocabulario
 * compartido de bounds vive en `@/lib/types/search` y el mapa es:
 * `distanciaKm`→`hastaKm`, `precioMin`→`desdePrecio`,
 * `precioMax`→`hastaPrecio`, `lat`/`lng`→`LatLng`, `servicios`→serviceIds.
 * No se renombra acá: estos nombres son el contrato de la URL
 * (parse/serialización + tests).
 */
export interface HeroFilters {
  servicios: number[];
  donde: string;
  /** Día puntual o inicio de rango (yyyy-mm-dd). `undefined` = sin filtro fecha. */
  desde: string | undefined;
  /** Fin de rango (yyyy-mm-dd). `undefined` = día puntual (si hay `desde`). */
  hasta: string | undefined;
  /** Inicio de rango horario (HH:mm). */
  horaDesde: string | undefined;
  /** Fin de rango horario (HH:mm). Igual a `horaDesde` = hora puntual. */
  horaHasta: string | undefined;
  lat: number | undefined;
  lng: number | undefined;
  /** `Hasta X km`. `undefined` = sin tope (el slider al máximo borra el param). */
  distanciaKm: number | undefined;
  /** `Desde $X` sobre la suma de elegidos. `undefined` = sin piso. */
  precioMin: number | undefined;
  /** `Hasta $X` sobre la suma de elegidos. `undefined` = sin tope. */
  precioMax: number | undefined;
  /**
   * El local que se eligió en "Buscar local" (su nombre). Es un **filtro
   * más** del panel (decisión del usuario, 2026-10-20): se aplica con el mismo
   * CTA que el resto y NO borra los demás filtros.
   *
   * Va por nombre y no por id porque es lo que el control de sugerencias
   * maneja (texto) y lo que muestra el chip; el id/slug viajan en el DTO de la
   * búsqueda, así que en Fase 2 el salto a id es local.
   */
  local: string | undefined;
}

export const EMPTY_HERO_FILTERS: HeroFilters = {
  servicios: [],
  donde: '',
  desde: undefined,
  hasta: undefined,
  horaDesde: undefined,
  horaHasta: undefined,
  lat: undefined,
  lng: undefined,
  distanciaKm: undefined,
  precioMin: undefined,
  precioMax: undefined,
  local: undefined,
};

// ---------------------------------------------------------------------------
// Fechas (hora local; la URL guarda yyyy-mm-dd sin zona)
// ---------------------------------------------------------------------------

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function todayStr(now: Date = new Date()): string {
  return toISODate(now);
}

/**
 * `yyyy-mm-dd` → Date local (mediodía: evita el borde de la zona horaria,
 * igual que el resto de las fechas de este módulo). Es el inverso de
 * `toISODate`; lo usan el calendario del panel y el conteo del footer.
 */
export function isoToDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

export function addDaysISO(iso: string, n: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  return toISODate(new Date(y, m - 1, d + n));
}

/** Días que tiene un mes (sirve para recortar el día tipeado). */
export function daysInMonth(iso: string): number {
  const [y, m] = iso.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}

/** Mes de un `yyyy-mm-dd`, como `yyyy-mm` (prefijo de `diffDaysISO`). */
export function monthOf(iso: string): string {
  return iso.slice(0, 7);
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** yyyy-mm-dd válido en calendario (fail-soft: inválido → undefined). */
export function parseISODate(raw: string | null): string | undefined {
  if (raw === null || !ISO_DATE_RE.test(raw)) return undefined;
  const [y, m, d] = raw.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return undefined;
  return raw;
}

const HHMM_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

/** HH:mm válido (fail-soft: inválido → undefined). */
export function parseHHMM(raw: string | null): string | undefined {
  if (raw === null || !HHMM_RE.test(raw)) return undefined;
  return raw;
}

/**
 * Tope del rango de días (decisión del usuario 2026-10-07). Es una regla de
 * negocio, no de pantalla: se aplica al parseo de la URL, a los campos, a los
 * presets y a los días que el calendario deja seleccionables.
 */
export const MAX_RANGO_DIAS = 60;

/** Rango que escribe cada preset de día (`hasta` ausente = día puntual). */
export function diaPresetRange(
  value: DayPreset,
  today: string = todayStr(),
): { desde: string; hasta?: string } {
  if (value === 'hoy') return { desde: today };
  if (value === 'manana') return { desde: addDaysISO(today, 1) };
  if (value === 'mes') {
    const [y, m] = today.split('-').map(Number);
    const last = toISODate(new Date(y, m, 0));
    // Si el mes ya se está acabando, "este mes" es hoy (día puntual): el tramo
    // que falta no se inventa hacia atrás y el preset sigue comparable con un
    // estado sin `hasta`.
    return { desde: today, hasta: last <= today ? undefined : last };
  }
  return { desde: today, hasta: addDaysISO(today, 6) };
}

/** El rango vigente ¿coincide con un preset? (para etiquetas y toggle). */
export function matchDiaPreset(
  desde: string | undefined,
  hasta: string | undefined,
  today: string = todayStr(),
): DayPreset | undefined {
  if (desde === undefined) return undefined;
  for (const p of DAY_PRESETS) {
    const r = diaPresetRange(p.value, today);
    if (r.desde === desde && (r.hasta ?? undefined) === hasta) return p.value;
  }
  return undefined;
}

/** El rango horario vigente ¿coincide con una franja? */
export function matchSlotPreset(
  horaDesde: string | undefined,
  horaHasta: string | undefined,
): SlotPreset | undefined {
  if (horaDesde === undefined || horaHasta === undefined) return undefined;
  for (const p of SLOT_PRESETS) {
    const [a, b] = SLOT_HOURS[p.value];
    if (a === horaDesde && b === horaHasta) return p.value;
  }
  return undefined;
}

const WEEKDAYS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

/**
 * Meses en sigla. **Una sola definición**: la usan el texto de los filtros
 * (`filter-summaries`), el campo Día del panel (que lo usa de afijo y para
 * parsear `07 OCT`) y los rótulos de fecha corta. Estaba duplicada en dos
 * archivos y sólo con el mismo propósito.
 */
export const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/** `2026-09-24` → `jue 24` (visual, sin año: los filtros viven en semanas). */
export function formatFechaCorta(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return `${WEEKDAYS[new Date(y, m - 1, d).getDay()]} ${d}`;
}

/** Etiqueta del filtro fecha: preset (`Hoy`) o rango (`jue 24 → sáb 26`). */
export function formatDia(
  desde: string | undefined,
  hasta: string | undefined,
  today: string = todayStr(),
): string {
  if (desde === undefined) return '';
  const preset = matchDiaPreset(desde, hasta, today);
  if (preset !== undefined) return DAY_PRESETS.find((p) => p.value === preset)?.label ?? '';
  if (hasta === undefined || hasta === desde) return formatFechaCorta(desde);
  return `${formatFechaCorta(desde)} → ${formatFechaCorta(hasta)}`;
}

/** `14:00` → `14`; `14:30` → `14:30` (el slider trabaja horas enteras). */
function formatHoraCorta(hhmm: string): string {
  return hhmm.endsWith(':00') ? String(Number(hhmm.slice(0, 2))) : hhmm;
}

/** Etiqueta del filtro hora: franja (`Tarde`) o rango (`14–19h`, `14h` puntual). */
export function formatHora(
  horaDesde: string | undefined,
  horaHasta: string | undefined,
): string {
  if (horaDesde === undefined || horaHasta === undefined) return '';
  const preset = matchSlotPreset(horaDesde, horaHasta);
  if (preset !== undefined) return SLOT_PRESETS.find((p) => p.value === preset)?.label ?? '';
  const a = formatHoraCorta(horaDesde);
  if (horaHasta === horaDesde) return `${a}h`;
  return `${a}–${formatHoraCorta(horaHasta)}h`;
}

// ---------------------------------------------------------------------------
// Campos editables del panel (formato es-AR; la UI los compone con
// `tabular-nums` — regla de tipografía de la identidad)
// ---------------------------------------------------------------------------

const PRECIO_FMT = new Intl.NumberFormat('es-AR');

/** `10000` → `10.000` (miles con punto, locale es-AR). */
export function formatPrecio(precio: number): string {
  return PRECIO_FMT.format(precio);
}

/** `10.000` / `10000a` / `` → número (basura se ignora; vacío = sin límite). */
export function parsePrecioCampo(raw: string): number | undefined {
  const digits = raw.replace(/\D/g, '');
  if (digits === '') return undefined;
  const n = Number(digits);
  return Number.isFinite(n) ? n : undefined;
}

/**
 * `2` / `2.5` / `2,5` / `10 km` → número (el recorte a km enteros lo hace
 * `normalize` en el campo). NO sirve `parsePrecioCampo` acá: borra el punto
 * y `2,5` se volvería 25 km.
 */
export function parseKmCampo(raw: string): number | undefined {
  const t = raw.replace(',', '.').replace(/[^\d.]/g, '');
  if (t === '' || t === '.') return undefined;
  const n = Number(t);
  return Number.isFinite(n) ? n : undefined;
}

/** `2026-09-24` → `24/09/2026` (campo Día; el modelo sigue siendo yyyy-mm-dd). */
export function formatFechaCampo(iso: string | undefined): string {
  if (iso === undefined) return '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

/** `2026-10-05` → `05` (campo Día: dos cifras, sin mes — ver `parseDiaCampo`). */
export function formatDiaCampo(iso: string | undefined): string {
  return iso === undefined ? '' : iso.slice(8, 10);
}

/** Días entre dos `yyyy-mm-dd` (positivo si `to` es posterior). */
export function diffDays(from: string, to: string): number {
  return Math.round((isoToDate(to).getTime() - isoToDate(from).getTime()) / 86400000);
}

/**
 * Campo Día del panel: **sólo el número del día, siempre dos cifras** (`05`,
 * `28`). El mes no se escribe: lo pone el contexto (la barra de días y el
 * calendario, que están en la misma línea) y el cambio de mes se marca con el
 * filete de la barra. Un día sin mes no se puede resolver solo, así que el
 * parser necesita el mes: `contexto` es el `yyyy-mm-dd` del otro extremo (o el
 * del propio valor) y el día se recorta contra los días que tiene ese mes.
 *
 * Fail-soft como `parseFechaCampo`: `null` = texto a corregir, `undefined` =
 * vacío (= sin filtro).
 */
export function parseDiaCampo(raw: string, contexto: string | undefined): string | null | undefined {
  const t = raw.trim();
  if (t === '') return undefined;
  if (!/^\d{1,2}$/.test(t)) return null;
  if (contexto === undefined) return null;
  const mes = monthOf(contexto);
  const dia = Math.min(Number(t), daysInMonth(contexto));
  return `${mes}-${pad2(dia)}`;
}

/**
 * `24/09/2026` → `2026-09-24`. Fail-soft: cualquier cosa que no sea una fecha
 * real devuelve `null` (texto a corregir), y `undefined` sólo para vacío
 * (= sin límite, como los rangos de `desde/hasta`).
 */
export function parseFechaCampo(raw: string): string | null | undefined {
  const t = raw.trim();
  if (t === '') return undefined;
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(t);
  if (m === null) return null;
  const d = Number(m[1]);
  const mo = Number(m[2]);
  const y = Number(m[3]);
  const dt = new Date(y, mo - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
  return toISODate(dt);
}

/** `9` → `09:00`, `14:30` → `14:30` (campo Hora; el modelo es HH:mm). */
export function formatHoraCampo(hhmm: string | undefined): string {
  return hhmm ?? '';
}

/**
 * `HH:mm` → minutos desde las 00:00 (`09:15` ⇎ 555). `undefined` ⇎
 * `undefined`: es la conversión que el paso de `+`/`−` necesita, porque
 * `09:15` no es un número parseable.
 */
export function hhmmAMin(hhmm: string | undefined): number | undefined {
  if (hhmm === undefined) return undefined;
  return Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
}

/** Minutos desde las 00:00 → `HH:mm` (555 → `09:15`). */
export function minAHhmm(min: number): string {
  const m = Math.round(min);
  return `${pad2(Math.floor(m / 60))}:${pad2(m % 60)}`;
}

/**
 * `9` / `9:30` / `0930` / `9h30` → `09:00` / `09:30`; fuera de rango o con
 * letras → `null` (texto a corregir); vacío → `undefined` (= sin límite).
 */
export function parseHoraCampo(raw: string): string | null | undefined {
  const t = raw.trim();
  if (t === '') return undefined;
  let h: number;
  let min: number;
  if (/[:h]/i.test(t)) {
    const m = /^(\d{1,2})\s*[:h]\s*(\d{1,2})?$/i.exec(t);
    if (m === null) return null;
    h = Number(m[1]);
    min = m[2] === undefined ? 0 : Number(m[2]);
  } else {
    const digits = t.replace(/\D/g, '');
    if (digits.length === 0 || digits.length > 4) return null;
    h = digits.length <= 2 ? Number(digits) : Number(digits.slice(0, -2));
    min = digits.length <= 2 ? 0 : Number(digits.slice(-2));
  }
  if (h > 23 || min > 59) return null;
  return `${pad2(h)}:${pad2(min)}`;
}

// ---------------------------------------------------------------------------
// URL (fail-soft por campo; `dia/franja` viejos se descartan — eran M1 interino)
// ---------------------------------------------------------------------------

function parseNumberList(raw: string | null): number[] {
  if (raw === null || raw.trim() === '') return [];
  const parsed = raw
    .split(',')
    .map((part) => Number(part.trim()))
    .filter((n) => Number.isInteger(n) && n > 0);
  return [...new Set(parsed)].slice(0, 20);
}

function parseCoord(raw: string | null): number | undefined {
  if (raw === null || raw.trim() === '') return undefined;
  const n = Number(raw);
  return Number.isFinite(n) ? n : undefined;
}

/** Entero 0..max para sliders (fail-soft: fuera de rango o no-numérico → undefined). */
function parseCappedInt(raw: string | null, max: number): number | undefined {
  if (raw === null || raw.trim() === '') return undefined;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 0 || n > max) return undefined;
  return n;
}

/**
 * Lee los filtros del Hero desde los URL params (fuente única de verdad).
 *
 * Fail-soft por campo: si un parámetro es inválido se descarta SOLO ese campo,
 * conservando el resto. Rangos invertidos (`hasta` < `desde`) pierden el `hasta`
 * (queda día/hora puntual), nunca todo el filtro. En precio manda la
 * misma regla: el segundo término se pierde, o sea `precioMax` (el piso
 * sobrevive, igual que `desde`). La distancia es solo un tope (sin piso,
 * decisión 2026-10-19). Un rango de días más largo que
 * `MAX_RANGO_DIAS` se recorta contra el tope (se conserva el `desde`): una URL
 * a mano no puede abrir un tramo que la pantalla no permite elegir.
 */
export function parseHeroFilters(params: URLSearchParams): HeroFilters {
  const servicios = parseNumberList(params.get('servicios'));
  const donde = (params.get('donde') ?? '').trim();
  const desde = parseISODate(params.get('desde'));
  const hastaRaw = parseISODate(params.get('hasta'));
  const hastaVálido =
    hastaRaw !== undefined && desde !== undefined && hastaRaw >= desde ? hastaRaw : undefined;
  const hasta =
    hastaVálido !== undefined && desde !== undefined && diffDays(desde, hastaVálido) > MAX_RANGO_DIAS - 1
      ? addDaysISO(desde, MAX_RANGO_DIAS - 1)
      : hastaVálido;
  const horaDesde = parseHHMM(params.get('horaDesde'));
  const horaHastaRaw = parseHHMM(params.get('horaHasta'));
  const horaHasta =
    horaHastaRaw !== undefined && horaDesde !== undefined && horaHastaRaw >= horaDesde
      ? horaHastaRaw
      : undefined;
  const lat = parseCoord(params.get('lat'));
  const lng = parseCoord(params.get('lng'));
  const local = (params.get('local') ?? '').trim();

  const distanciaKm = parseCappedInt(params.get('distancia'), MAX_DISTANCIA_KM);
  const precioMin = parseCappedInt(params.get('precioMin'), MAX_PRECIO);
  let precioMax = parseCappedInt(params.get('precio'), MAX_PRECIO);
  if (precioMin !== undefined && precioMax !== undefined && precioMin > precioMax) {
    precioMax = undefined;
  }

  return {
    ...EMPTY_HERO_FILTERS,
    servicios,
    donde: donde.length <= MAX_DONDE_LENGTH ? donde : '',
    desde,
    hasta,
    horaDesde,
    horaHasta,
    lat: lat !== undefined && lat >= -90 && lat <= 90 ? lat : undefined,
    lng: lng !== undefined && lng >= -180 && lng <= 180 ? lng : undefined,
    distanciaKm,
    precioMin,
    precioMax,
    local: local !== '' && local.length <= MAX_DONDE_LENGTH ? local : undefined,
  };
}

/** Escribe los filtros del Hero sobre una query existente (merge, no borra M2/M3). */
export function serializeHeroFilters(filters: HeroFilters, base: URLSearchParams): string {
  const next = new URLSearchParams(base.toString());
  // Params retirados del contrato (2026-10-19): se limpian al escribir para que
  // una URL vieja no los arrastre.
  next.delete('buscar');
  next.delete('distanciaMin');
  if (filters.servicios.length > 0) next.set('servicios', filters.servicios.join(','));
  else next.delete('servicios');
  if (filters.donde.trim() !== '') next.set('donde', filters.donde.trim());
  else next.delete('donde');
  if (filters.desde !== undefined) next.set('desde', filters.desde);
  else next.delete('desde');
  if (filters.hasta !== undefined) next.set('hasta', filters.hasta);
  else next.delete('hasta');
  if (filters.horaDesde !== undefined) next.set('horaDesde', filters.horaDesde);
  else next.delete('horaDesde');
  if (filters.horaHasta !== undefined) next.set('horaHasta', filters.horaHasta);
  else next.delete('horaHasta');
  if (filters.lat !== undefined) next.set('lat', String(filters.lat));
  else next.delete('lat');
  if (filters.lng !== undefined) next.set('lng', String(filters.lng));
  else next.delete('lng');
  if (filters.distanciaKm !== undefined) next.set('distancia', String(filters.distanciaKm));
  else next.delete('distancia');
  if (filters.precioMin !== undefined) next.set('precioMin', String(filters.precioMin));
  else next.delete('precioMin');
  if (filters.precioMax !== undefined) next.set('precio', String(filters.precioMax));
  else next.delete('precio');
  if (filters.local !== undefined && filters.local.trim() !== '') {
    next.set('local', filters.local.trim());
  } else next.delete('local');
  const query = next.toString();
  return query === '' ? '' : `?${query}`;
}
