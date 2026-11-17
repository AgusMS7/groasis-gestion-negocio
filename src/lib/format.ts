/**
 * Groasis — Formateadores de presentación (hogar único).
 *
 * Por qué un módulo propio (F-21, 2026-11-16): `hero-params` es el módulo del
 * querystring —presets, parseo y serialización de la URL, 558 líneas, 30+
 * exports—. Un modelo de contenido de UI (`explorer-model`) dependía de él
 * **sólo para formatear moneda**, y con él arrastraba Zod y el contrato de la
 * búsqueda al bundle del cliente.
 *
 * Acá viven los formateadores de PRESENTACIÓN, sin dependencias: los importan
 * tanto la URL (`hero-params` los reexporta, así el contrato público no
 * cambia) como la UI. Las conversiones de ida y vuelta de los campos (parsers)
 * siguen en `hero-params`, que es donde vive su contrato.
 */

const PRECIO_FMT = new Intl.NumberFormat('es-AR');

/** `10000` → `10.000` (miles con punto, locale es-AR). */
export function formatPrecio(precio: number): string {
  return PRECIO_FMT.format(precio);
}

/** Días en sigla, domingo primero (el mismo orden de `Date.getDay()`). */
const WEEKDAYS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

/** `2026-09-24` → `jue 24` (visual, sin año: los filtros viven en semanas). */
export function formatFechaCorta(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return `${WEEKDAYS[new Date(y, m - 1, d).getDay()]} ${d}`;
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

/** `09:00` → `09:00` (campo Hora; el modelo es HH:mm y vacío = sin límite). */
export function formatHoraCampo(hhmm: string | undefined): string {
  return hhmm ?? '';
}
