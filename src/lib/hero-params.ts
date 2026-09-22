import { z } from 'zod';

/**
 * Groasis — Filtros rápidos del Hero (M1) con URL params como única fuente.
 *
 * Qué/Dónde/Cuándo del hero setean los mismos params que la barra específica
 * (M2) y el explorer (M3) van a leer. Vacío = sin filtro (param ausente).
 * Validación con Zod en el límite (URL → filtros), según code-quality §5.
 */

export const dayPresetSchema = z.enum(['hoy', 'manana', 'semana']);
export type DayPreset = z.output<typeof dayPresetSchema>;

export const slotPresetSchema = z.enum(['manana', 'tarde', 'noche']);
export type SlotPreset = z.output<typeof slotPresetSchema>;

export const DAY_PRESETS: ReadonlyArray<{ value: DayPreset; label: string }> = [
  { value: 'hoy', label: 'Hoy' },
  { value: 'manana', label: 'Mañana' },
  { value: 'semana', label: 'Esta semana' },
];

export const SLOT_PRESETS: ReadonlyArray<{ value: SlotPreset; label: string }> = [
  { value: 'manana', label: 'Mañana' },
  { value: 'tarde', label: 'Tarde' },
  { value: 'noche', label: 'Noche' },
];

/** Límite de caracteres de `donde` (tope del contrato; mismo valor en el setter). */
export const MAX_DONDE_LENGTH = 120;

export interface HeroFilters {
  servicios: number[];
  donde: string;
  dia: DayPreset | undefined;
  franja: SlotPreset | undefined;
  lat: number | undefined;
  lng: number | undefined;
}

export const EMPTY_HERO_FILTERS: HeroFilters = {
  servicios: [],
  donde: '',
  dia: undefined,
  franja: undefined,
  lat: undefined,
  lng: undefined,
};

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

/**
 * Lee los filtros del Hero desde los URL params (fuente única de verdad).
 *
 * Fail-soft por campo: si un parámetro es inválido se descarta SOLO ese campo,
 * conservando el resto. (La versión anterior validaba todo-en-uno con el
 * schema y un solo parámetro fuera de rango —p.ej. `donde` > 120 caracteres—
 * tiraba la selección completa, incluidos los servicios ya elegidos.)
 */
export function parseHeroFilters(params: URLSearchParams): HeroFilters {
  const servicios = parseNumberList(params.get('servicios'));
  const donde = (params.get('donde') ?? '').trim();
  const dia = params.get('dia');
  const franja = params.get('franja');
  const lat = parseCoord(params.get('lat'));
  const lng = parseCoord(params.get('lng'));

  return {
    ...EMPTY_HERO_FILTERS,
    servicios,
    donde: donde.length <= MAX_DONDE_LENGTH ? donde : '',
    dia: dia !== null && dayPresetSchema.safeParse(dia).success ? (dia as DayPreset) : undefined,
    franja: franja !== null && slotPresetSchema.safeParse(franja).success ? (franja as SlotPreset) : undefined,
    lat: lat !== undefined && lat >= -90 && lat <= 90 ? lat : undefined,
    lng: lng !== undefined && lng >= -180 && lng <= 180 ? lng : undefined,
  };
}

/** Escribe los filtros del Hero sobre una query existente (merge, no borra M2/M3). */
export function serializeHeroFilters(filters: HeroFilters, base: URLSearchParams): string {
  const next = new URLSearchParams(base.toString());
  if (filters.servicios.length > 0) next.set('servicios', filters.servicios.join(','));
  else next.delete('servicios');
  if (filters.donde.trim() !== '') next.set('donde', filters.donde.trim());
  else next.delete('donde');
  if (filters.dia !== undefined) next.set('dia', filters.dia);
  else next.delete('dia');
  if (filters.franja !== undefined) next.set('franja', filters.franja);
  else next.delete('franja');
  if (filters.lat !== undefined) next.set('lat', String(filters.lat));
  else next.delete('lat');
  if (filters.lng !== undefined) next.set('lng', String(filters.lng));
  else next.delete('lng');
  const query = next.toString();
  return query === '' ? '' : `?${query}`;
}
