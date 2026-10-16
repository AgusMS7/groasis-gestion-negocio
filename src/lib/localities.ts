/**
 * Groasis — Localidades del Dónde (hardcode interino).
 *
 * Barrios de CABA donde están los locales del mock. El Autocomplete de Google
 * va diferido por costo (ver `decisions.md`). Lo comparten el Hero y el panel
 * de filtros para sugerir lo mismo en ambos lados.
 */

export const LOCALITIES: readonly string[] = [
  'Palermo',
  'Belgrano',
  'Recoleta',
  'Caballito',
  'Almagro',
  'Villa Crespo',
  'Colegiales',
  'Núñez',
];

/** Comparación sin tildes ni mayúsculas para el filtrado de sugerencias. */
export function normalizeLocality(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}
